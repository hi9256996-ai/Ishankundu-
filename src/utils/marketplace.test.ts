import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PLATFORM_SETTINGS,
  canTransitionOrderStatus,
  filterAndSortServices,
  getOrderDeadlineState,
  hasDuplicateActiveOrder,
  isTerminalOrderStatus,
  slugify,
  validateOrderInput,
  validatePortfolioFile,
  validateServiceInput,
} from './marketplace';
import { Order, SellerProfile, ServiceListing } from '../types/marketplace';

test('Phase 1 monetization flags remain strictly disabled by default', () => {
  assert.equal(DEFAULT_PLATFORM_SETTINGS.paymentsEnabled, false);
  assert.equal(DEFAULT_PLATFORM_SETTINGS.commissionEnabled, false);
  assert.equal(DEFAULT_PLATFORM_SETTINGS.commissionRate, 0);
  assert.equal(DEFAULT_PLATFORM_SETTINGS.membershipsEnabled, false);
  assert.equal(DEFAULT_PLATFORM_SETTINGS.featuredListingsEnabled, false);
  assert.equal(DEFAULT_PLATFORM_SETTINGS.advertisementsEnabled, false);
  assert.equal(DEFAULT_PLATFORM_SETTINGS.platformFeesEnabled, false);
  assert.equal(DEFAULT_PLATFORM_SETTINGS.paidPromotionsEnabled, false);
  assert.equal(DEFAULT_PLATFORM_SETTINGS.referralRewardsEnabled, false);
});

test('Default categories include all 11 gaming creator categories', () => {
  assert.equal(DEFAULT_CATEGORIES.length, 11);
  assert.ok(DEFAULT_CATEGORIES.some((c) => c.slug === 'free-fire-montage-editing'));
  assert.ok(DEFAULT_CATEGORIES.some((c) => c.slug === 'gaming-thumbnails'));
});

test('Order lifecycle enforces valid transitions and terminal locks', () => {
  assert.equal(canTransitionOrderStatus('pending', 'accepted'), true);
  assert.equal(canTransitionOrderStatus('pending', 'completed'), false);
  assert.equal(canTransitionOrderStatus('submitted', 'revision_requested'), true);
  assert.equal(canTransitionOrderStatus('submitted', 'completed'), true);
  assert.equal(canTransitionOrderStatus('completed', 'pending'), false);
  assert.equal(isTerminalOrderStatus('completed'), true);
  assert.equal(isTerminalOrderStatus('in_progress'), false);
});

test('Order deadline state detects overdue, due soon, and on track', () => {
  const now = 1_700_000_000_000;
  assert.equal(getOrderDeadlineState(now - 1000, 'in_progress', now), 'overdue');
  assert.equal(getOrderDeadlineState(now + 3_600_000, 'in_progress', now), 'due_soon');
  assert.equal(getOrderDeadlineState(now + 48 * 3_600_000, 'in_progress', now), 'on_track');
  assert.equal(getOrderDeadlineState(now - 1000, 'completed', now), 'closed');
});

test('Duplicate active order protection prevents duplicate non-terminal orders', () => {
  const orders: Order[] = [
    {
      orderId: 'ord_1',
      customerId: 'cust_1',
      customerName: 'A',
      sellerId: 'sell_1',
      sellerName: 'B',
      serviceId: 'svc_1',
      serviceTitle: 'Montage',
      agreedPrice: 500,
      currency: 'INR',
      agreedScope: 'Full edit',
      requirements: 'Clips',
      deliveryDeadline: Date.now() + 86400000,
      revisionsAllowed: 2,
      revisionsUsed: 0,
      status: 'in_progress',
      paymentStatus: 'arrangement_pending',
      reviewSubmitted: false,
    },
  ];
  assert.equal(hasDuplicateActiveOrder(orders, 'cust_1', 'svc_1'), true);
  assert.equal(hasDuplicateActiveOrder(orders, 'cust_1', 'svc_2'), false);
});

test('Service filtering and sorting handles query, verified toggle, and price sort', () => {
  const services: ServiceListing[] = [
    {
      serviceId: 's1',
      sellerId: 'u1',
      sellerName: 'Rohan',
      sellerVerified: true,
      title: 'Free Fire Velocity Montage',
      slug: 'free-fire-velocity',
      categoryId: 'free-fire-montage-editing',
      categoryName: 'Free Fire Montage Editing',
      description: 'Pro 60fps sync montage',
      price: 800,
      currency: 'INR',
      deliveryDays: 2,
      revisionsLimit: 2,
      skills: ['After Effects', 'Velocity'],
      status: 'active',
      viewsCount: 10,
      ordersCount: 2,
      ratingAvg: 4.9,
      reviewCount: 4,
      createdAt: 100,
    },
    {
      serviceId: 's2',
      sellerId: 'u2',
      sellerName: 'Arjun',
      sellerVerified: false,
      title: 'Gaming Thumbnail 3D',
      slug: 'gaming-thumbnail-3d',
      categoryId: 'gaming-thumbnails',
      categoryName: 'Gaming Thumbnails',
      description: 'Blender 3D lighting thumbnail',
      price: 350,
      currency: 'INR',
      deliveryDays: 1,
      revisionsLimit: 1,
      skills: ['Blender', 'Photoshop'],
      status: 'active',
      viewsCount: 5,
      ordersCount: 1,
      ratingAvg: 4.5,
      reviewCount: 1,
      createdAt: 200,
    },
  ];
  const sellers: Record<string, SellerProfile> = {
    u1: {
      sellerId: 'u1',
      displayName: 'Rohan',
      availability: 'available',
      verificationStatus: 'approved',
      ratingAvg: 4.9,
      reviewCount: 4,
      completedOrdersCount: 2,
    },
  };

  const verifiedOnly = filterAndSortServices(services, sellers, { verifiedOnly: true });
  assert.equal(verifiedOnly.length, 1);
  assert.equal(verifiedOnly[0].serviceId, 's1');

  const searchBlender = filterAndSortServices(services, sellers, { query: 'blender' });
  assert.equal(searchBlender.length, 1);
  assert.equal(searchBlender[0].serviceId, 's2');

  const sortedPrice = filterAndSortServices(services, sellers, { sortBy: 'price_asc' });
  assert.equal(sortedPrice[0].serviceId, 's2');
});

test('Validation helpers reject invalid service, order, and portfolio upload payloads', () => {
  assert.ok(validateServiceInput({ title: 'Hi', description: 'short', price: 0, deliveryDays: 1, revisionsLimit: 1, categoryId: 'x' }));
  assert.equal(
    validateServiceInput({
      title: 'Pro Gaming Thumbnail',
      description: 'High CTR gaming thumbnail with custom 3D lighting.',
      price: 499,
      deliveryDays: 2,
      revisionsLimit: 2,
      categoryId: 'gaming-thumbnails',
    }),
    null,
  );
  assert.ok(
    validateOrderInput({
      customerId: 'u1',
      sellerId: 'u1',
      agreedScope: 'Valid scope',
      requirements: 'Valid reqs',
      agreedPrice: 500,
    }),
  );
  assert.ok(validatePortfolioFile({ type: 'application/x-msdownload', size: 1000 }));
  assert.equal(validatePortfolioFile({ type: 'image/webp', size: 1024 * 1024 }), null);
  assert.equal(slugify('Free Fire Montage! 2026'), 'free-fire-montage-2026');
});
