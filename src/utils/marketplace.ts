import {
  Category,
  Order,
  OrderPaymentStatus,
  OrderStatus,
  PlatformSettings,
  SellerProfile,
  ServiceListing,
} from '../types/marketplace';

export const SUPER_ADMIN_EMAILS = [
  'ratankundu8654@gmail.com',
  'hi9256996@gmail.com',
] as const;

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  paymentsEnabled: false,
  commissionEnabled: false,
  commissionRate: 0,
  membershipsEnabled: false,
  featuredListingsEnabled: false,
  advertisementsEnabled: false,
  platformFeesEnabled: false,
  paidPromotionsEnabled: false,
  referralRewardsEnabled: false,
  announcementBanner: '',
  promoHeadline: 'Create. Connect. Earn. Grow.',
  promoSubtext:
    'The independent gaming creator marketplace. Zero platform commission in Phase 1 — connect directly with gaming editors, thumbnail designers, and motion artists.',
  featuredCategoryIds: [],
  featuredSellerIds: [],
  productionDomain: '',
  searchConsoleToken: '',
};

export const DEFAULT_CATEGORIES: Omit<Category, 'updatedAt'>[] = [
  {
    categoryId: 'gaming-video-editing',
    name: 'Gaming Video Editing',
    nameBn: 'গেমিং ভিডিও এডিটিং',
    slug: 'gaming-video-editing',
    description: 'Long-form YouTube gaming edits, highlights, pacing, sound design, and retention cuts.',
    orderIndex: 1,
    active: true,
  },
  {
    categoryId: 'free-fire-montage-editing',
    name: 'Free Fire Montage Editing',
    nameBn: 'ফ্রি ফায়ার মন্তাজ এডিটিং',
    slug: 'free-fire-montage-editing',
    description: 'Velocity sync, beat-matched gameplay clips, color grading, and SFX montages.',
    orderIndex: 2,
    active: true,
  },
  {
    categoryId: 'gaming-thumbnails',
    name: 'Gaming Thumbnails',
    nameBn: 'গেমিং থাম্বনেইল',
    slug: 'gaming-thumbnails',
    description: 'High-CTR 3D renders, character lighting, and bold YouTube gaming thumbnails.',
    orderIndex: 3,
    active: true,
  },
  {
    categoryId: 'gaming-logos',
    name: 'Gaming Logos',
    nameBn: 'গেমিং লোগো',
    slug: 'gaming-logos',
    description: 'Custom esports team emblems, creator wordmarks, and mascot insignias.',
    orderIndex: 4,
    active: true,
  },
  {
    categoryId: 'gaming-banners',
    name: 'Gaming Banners',
    nameBn: 'গেমিং ব্যানার',
    slug: 'gaming-banners',
    description: 'Channel headers and tournament banners tailored for YouTube, Twitch, and Discord.',
    orderIndex: 5,
    active: true,
  },
  {
    categoryId: 'youtube-channel-branding',
    name: 'YouTube Channel Branding',
    nameBn: 'ইউটিউব চ্যানেল ব্র্যান্ডিং',
    slug: 'youtube-channel-branding',
    description: 'Unified channel identity kits including avatar, banner, end screens, and watermarks.',
    orderIndex: 6,
    active: true,
  },
  {
    categoryId: 'intro-and-outro-design',
    name: 'Intro and Outro Design',
    nameBn: 'ইন্ট্রো ও আউট্রো ডিজাইন',
    slug: 'intro-and-outro-design',
    description: 'Animated channel openers and subscribe end-card animations.',
    orderIndex: 7,
    active: true,
  },
  {
    categoryId: 'stream-overlays',
    name: 'Stream Overlays',
    nameBn: 'স্ট্রিম ওভারলে',
    slug: 'stream-overlays',
    description: 'OBS-ready webcam frames, alert boxes, starting-soon screens, and stinger transitions.',
    orderIndex: 8,
    active: true,
  },
  {
    categoryId: 'gaming-social-media-graphics',
    name: 'Gaming Social Media Graphics',
    nameBn: 'গেমিং সোশ্যাল মিডিয়া গ্রাফিক্স',
    slug: 'gaming-social-media-graphics',
    description: 'Tournament rosters, match-day posters, Instagram reels covers, and community graphics.',
    orderIndex: 9,
    active: true,
  },
  {
    categoryId: 'motion-graphics',
    name: 'Motion Graphics',
    nameBn: 'মোশন গ্রাফিক্স',
    slug: 'motion-graphics',
    description: '3D HUD animations, kinetic typography, VFX transitions, and creator title packs.',
    orderIndex: 10,
    active: true,
  },
  {
    categoryId: 'custom-gaming-creator-services',
    name: 'Custom Gaming Creator Services',
    nameBn: 'কাস্টম গেমিং সার্ভিস',
    slug: 'custom-gaming-creator-services',
    description: 'Tailored production workflows, channel audits, and multi-asset creator retainers.',
    orderIndex: 11,
    active: true,
  },
];

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['accepted', 'rejected', 'cancelled'],
  accepted: ['in_progress', 'cancelled', 'disputed'],
  rejected: [],
  in_progress: ['submitted', 'cancelled', 'disputed'],
  submitted: ['completed', 'revision_requested', 'disputed'],
  revision_requested: ['submitted', 'cancelled', 'disputed'],
  completed: [],
  cancelled: [],
  disputed: ['completed', 'cancelled'],
};

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return status === 'completed' || status === 'rejected' || status === 'cancelled';
}

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getAllowedNextOrderStatuses(current: OrderStatus): OrderStatus[] {
  return ORDER_STATUS_TRANSITIONS[current] ?? [];
}

export const PAYMENT_STATUS_LABELS: Record<OrderPaymentStatus, { en: string; bn: string }> = {
  not_applicable: { en: 'Not Applicable', bn: 'প্রযোজ্য নয়' },
  arrangement_pending: { en: 'Payment Arrangement Pending', bn: 'সরাসরি পেমেন্ট আলোচনা চলছে' },
  seller_reported_received: { en: 'Seller Reports Payment Received', bn: 'বিক্রেতা পেমেন্ট প্রাপ্তি জানিয়েছেন' },
  customer_confirmed: { en: 'Customer Confirms Payment', bn: 'ক্রেতা পেমেন্ট নিশ্চিত করেছেন' },
  disputed: { en: 'Payment Disputed', bn: 'পেমেন্ট সংক্রান্ত বিরোধ' },
};

export type DeadlineState = 'on_track' | 'due_soon' | 'overdue' | 'closed';

export function getOrderDeadlineState(
  deadlineMs: number,
  status: OrderStatus,
  nowMs: number = Date.now(),
): DeadlineState {
  if (isTerminalOrderStatus(status)) {
    return 'closed';
  }
  const diffMs = deadlineMs - nowMs;
  if (diffMs < 0) return 'overdue';
  if (diffMs <= 24 * 60 * 60 * 1000) return 'due_soon';
  return 'on_track';
}

export interface ServiceFilterParams {
  query?: string;
  categoryId?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  maxDeliveryDays?: number | null;
  minRating?: number | null;
  verifiedOnly?: boolean;
  availableOnly?: boolean;
  sortBy?: 'newest' | 'popular' | 'rating' | 'price_asc' | 'price_desc';
}

export function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'string') return Date.parse(ts) || 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return 0;
}

export function filterAndSortServices(
  services: ServiceListing[],
  sellersById: Record<string, SellerProfile>,
  params: ServiceFilterParams,
): ServiceListing[] {
  const q = (params.query || '').trim().toLowerCase();

  const filtered = services.filter((svc) => {
    if (svc.status !== 'active') return false;
    if (params.categoryId && params.categoryId !== 'all' && svc.categoryId !== params.categoryId) {
      return false;
    }
    if (params.minPrice != null && svc.price < params.minPrice) return false;
    if (params.maxPrice != null && svc.price > params.maxPrice) return false;
    if (params.maxDeliveryDays != null && svc.deliveryDays > params.maxDeliveryDays) return false;
    if (params.minRating != null && svc.ratingAvg < params.minRating) return false;

    const seller = sellersById[svc.sellerId];
    const isVerified = svc.sellerVerified || seller?.verificationStatus === 'approved';
    if (params.verifiedOnly && !isVerified) return false;
    if (params.availableOnly && seller && seller.availability !== 'available') return false;

    if (q) {
      const skillsText = (svc.skills || []).join(' ').toLowerCase();
      const sellerSkills = (seller?.skills || []).join(' ').toLowerCase();
      const haystack = `${svc.title} ${svc.sellerName} ${svc.categoryName} ${svc.description} ${skillsText} ${sellerSkills}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sortBy = params.sortBy || 'newest';
  return [...filtered].sort((a, b) => {
    if (sortBy === 'popular') {
      return (b.ordersCount * 5 + b.viewsCount) - (a.ordersCount * 5 + a.viewsCount);
    }
    if (sortBy === 'rating') {
      if (b.ratingAvg !== a.ratingAvg) return b.ratingAvg - a.ratingAvg;
      return b.reviewCount - a.reviewCount;
    }
    if (sortBy === 'price_asc') return a.price - b.price;
    if (sortBy === 'price_desc') return b.price - a.price;
    return toMillis(b.createdAt) - toMillis(a.createdAt);
  });
}

export function hasDuplicateActiveOrder(
  existingOrders: Order[],
  customerId: string,
  serviceId: string,
): boolean {
  return existingOrders.some(
    (order) =>
      order.customerId === customerId &&
      order.serviceId === serviceId &&
      !isTerminalOrderStatus(order.status),
  );
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100);
  return base || 'service';
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}

export function validateServiceInput(input: {
  title: string;
  description: string;
  price: number;
  deliveryDays: number;
  revisionsLimit: number;
  categoryId: string;
}): string | null {
  if (!input.title || input.title.trim().length < 4 || input.title.trim().length > 120) {
    return 'Service title must be between 4 and 120 characters.';
  }
  if (!input.categoryId) {
    return 'Please select a valid category.';
  }
  if (!input.description || input.description.trim().length < 10 || input.description.trim().length > 3000) {
    return 'Service description must be between 10 and 3000 characters.';
  }
  if (!Number.isFinite(input.price) || input.price <= 0 || input.price > 1000000) {
    return 'Price must be greater than 0 and up to 1,000,000.';
  }
  if (!Number.isInteger(input.deliveryDays) || input.deliveryDays < 1 || input.deliveryDays > 90) {
    return 'Delivery days must be a whole number between 1 and 90.';
  }
  if (!Number.isInteger(input.revisionsLimit) || input.revisionsLimit < 0 || input.revisionsLimit > 50) {
    return 'Revisions limit must be a whole number between 0 and 50.';
  }
  return null;
}

export function validateOrderInput(input: {
  customerId: string;
  sellerId: string;
  agreedScope: string;
  requirements: string;
  agreedPrice: number;
}): string | null {
  if (input.customerId === input.sellerId) {
    return 'You cannot place an order on your own service.';
  }
  if (!input.agreedScope || input.agreedScope.trim().length < 5 || input.agreedScope.trim().length > 1500) {
    return 'Agreed scope must be between 5 and 1500 characters.';
  }
  if (!input.requirements || input.requirements.trim().length < 3 || input.requirements.trim().length > 2000) {
    return 'Please enter clear project requirements (3 to 2000 characters).';
  }
  if (!Number.isFinite(input.agreedPrice) || input.agreedPrice <= 0) {
    return 'Order price must be greater than zero.';
  }
  return null;
}

export function validatePortfolioFile(file: { type: string; size: number }): string | null {
  const allowedImage = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const allowedVideo = ['video/mp4', 'video/webm'];
  if (allowedImage.includes(file.type)) {
    if (file.size > 8 * 1024 * 1024) return 'Portfolio image must be 8 MB or smaller.';
    return null;
  }
  if (allowedVideo.includes(file.type)) {
    if (file.size > 25 * 1024 * 1024) return 'Portfolio video preview must be 25 MB or smaller.';
    return null;
  }
  return 'Unsupported file format. Upload JPG, PNG, WEBP, GIF, MP4, or WEBM.';
}

export function validateAttachmentFile(file: { type: string; size: number }): string | null {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/zip', 'video/mp4', 'video/webm'];
  if (!allowed.includes(file.type)) {
    return 'Allowed attachment types: JPG, PNG, WEBP, PDF, ZIP, MP4, WEBM.';
  }
  if (file.size > 15 * 1024 * 1024) {
    return 'Attachment size must be 15 MB or smaller.';
  }
  return null;
}

export function formatPrice(amount: number, currency: 'INR' | 'USD' = 'INR'): string {
  if (currency === 'USD') {
    return `$${amount.toLocaleString('en-US')}`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}
