import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  AdminLog,
  AdminMember,
  AppLanguage,
  AppNotification,
  Category,
  ChatMessage,
  Conversation,
  CustomRequest,
  Dispute,
  MarketingCampaign,
  Order,
  OrderPaymentStatus,
  OrderStatus,
  PlatformSettings,
  PortfolioItem,
  ReferralRecord,
  ReportItem,
  Review,
  SellerProfile,
  ServiceListing,
  SupportTicket,
  UserPrivate,
  UserPublic,
  UserRole,
} from '../types/marketplace';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PLATFORM_SETTINGS,
  generateSafeId,
  slugify,
  SUPER_ADMIN_EMAILS,
} from '../utils/marketplace';

export async function syncUserOnAuth(
  firebaseUser: User,
  desiredRole: 'customer' | 'seller' = 'customer',
  referralUid?: string | null,
): Promise<{ publicProfile: UserPublic; privateProfile: UserPrivate; adminMember: AdminMember | null }> {
  const uid = firebaseUser.uid;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');

  let publicProfile: UserPublic;
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const displayName = (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Creator').slice(0, 80);
      const newPublic: Record<string, unknown> = {
        uid,
        displayName,
        photoURL: firebaseUser.photoURL || '',
        role: desiredRole,
        accountStatus: 'active',
        emailVerified: firebaseUser.emailVerified,
        preferredLanguage: 'en',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newPublic);
      publicProfile = {
        uid,
        displayName,
        photoURL: firebaseUser.photoURL || '',
        role: desiredRole,
        accountStatus: 'active',
        emailVerified: firebaseUser.emailVerified,
        preferredLanguage: 'en',
      };
    } else {
      publicProfile = snap.data() as UserPublic;
      if (publicProfile.emailVerified !== firebaseUser.emailVerified) {
        await updateDoc(userRef, {
          emailVerified: firebaseUser.emailVerified,
          updatedAt: serverTimestamp(),
        });
        publicProfile.emailVerified = firebaseUser.emailVerified;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  let privateProfile: UserPrivate;
  try {
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      const refCode = `FZ-${uid.slice(0, 8).toUpperCase()}`;
      const newPriv: Record<string, unknown> = {
        uid,
        email: firebaseUser.email || 'no-email@fragzivo.local',
        phone: '',
        wishlistIds: [],
        recentlyViewedIds: [],
        blockedUserIds: [],
        notifyOrders: true,
        notifyMessages: true,
        notifyAnnouncements: true,
        referralCode: refCode,
        referredBy: referralUid && referralUid !== uid ? referralUid.slice(0, 128) : '',
        updatedAt: serverTimestamp(),
      };
      await setDoc(privateRef, newPriv);
      privateProfile = {
        uid,
        email: firebaseUser.email || '',
        wishlistIds: [],
        recentlyViewedIds: [],
        blockedUserIds: [],
        notifyOrders: true,
        notifyMessages: true,
        notifyAnnouncements: true,
        referralCode: refCode,
        referredBy: referralUid && referralUid !== uid ? referralUid : '',
      };
      if (referralUid && referralUid !== uid) {
        const refId = generateSafeId('ref');
        await setDoc(doc(db, 'referralRecords', refId), {
          referralId: refId,
          referrerUid: referralUid,
          referredUid: uid,
          sourcePath: window.location.pathname,
          createdAt: serverTimestamp(),
        });
      }
    } else {
      privateProfile = privSnap.data() as UserPrivate;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
  }

  let adminMember: AdminMember | null = null;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists()) {
      adminMember = adminSnap.data() as AdminMember;
    }
  } catch {
    adminMember = null;
  }

  return { publicProfile: publicProfile!, privateProfile: privateProfile!, adminMember };
}

export function isUserSuperAdmin(email?: string | null, emailVerified?: boolean): boolean {
  if (!email || !emailVerified) return false;
  return SUPER_ADMIN_EMAILS.includes(email.toLowerCase() as (typeof SUPER_ADMIN_EMAILS)[number]);
}

export async function updateUserProfileFields(
  uid: string,
  updates: {
    displayName?: string;
    photoURL?: string;
    role?: 'customer' | 'seller';
    preferredLanguage?: AppLanguage;
  },
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) payload.displayName = updates.displayName.trim().slice(0, 80);
    if (updates.photoURL !== undefined) payload.photoURL = updates.photoURL.slice(0, 500);
    if (updates.role !== undefined) payload.role = updates.role;
    if (updates.preferredLanguage !== undefined) payload.preferredLanguage = updates.preferredLanguage;
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateUserPrivateSettings(
  uid: string,
  updates: Partial<Pick<UserPrivate, 'phone' | 'wishlistIds' | 'recentlyViewedIds' | 'blockedUserIds' | 'notifyOrders' | 'notifyMessages' | 'notifyAnnouncements'>>,
): Promise<void> {
  try {
    const refDoc = doc(db, 'users', uid, 'private', 'info');
    await updateDoc(refDoc, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/info`);
  }
}

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  try {
    const snap = await getDoc(doc(db, 'platformSettings', 'publicConfig'));
    if (!snap.exists()) return DEFAULT_PLATFORM_SETTINGS;
    return { ...DEFAULT_PLATFORM_SETTINGS, ...(snap.data() as PlatformSettings) };
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export async function savePlatformSettings(settings: PlatformSettings, adminUid: string): Promise<void> {
  try {
    await setDoc(doc(db, 'platformSettings', 'publicConfig'), {
      paymentsEnabled: Boolean(settings.paymentsEnabled),
      commissionEnabled: Boolean(settings.commissionEnabled),
      commissionRate: Number(settings.commissionRate) || 0,
      membershipsEnabled: Boolean(settings.membershipsEnabled),
      featuredListingsEnabled: Boolean(settings.featuredListingsEnabled),
      advertisementsEnabled: Boolean(settings.advertisementsEnabled),
      platformFeesEnabled: Boolean(settings.platformFeesEnabled),
      paidPromotionsEnabled: Boolean(settings.paidPromotionsEnabled),
      referralRewardsEnabled: Boolean(settings.referralRewardsEnabled),
      announcementBanner: (settings.announcementBanner || '').slice(0, 300),
      promoHeadline: (settings.promoHeadline || 'Create. Connect. Earn. Grow.').slice(0, 160),
      promoSubtext: (settings.promoSubtext || '').slice(0, 400),
      featuredCategoryIds: (settings.featuredCategoryIds || []).slice(0, 12),
      featuredSellerIds: (settings.featuredSellerIds || []).slice(0, 12),
      productionDomain: (settings.productionDomain || '').slice(0, 200),
      searchConsoleToken: (settings.searchConsoleToken || '').slice(0, 120),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(adminUid, 'UPDATE_PLATFORM_SETTINGS', 'platformSettings', 'publicConfig', 'Updated homepage/SEO/platform configuration');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platformSettings/publicConfig');
  }
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), orderBy('orderIndex', 'asc'), limit(50)));
    if (snap.empty) {
      return DEFAULT_CATEGORIES.map((c) => ({ ...c }));
    }
    return snap.docs.map((d) => d.data() as Category);
  } catch {
    return DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  }
}

export async function seedDefaultCategoriesAsAdmin(adminUid: string): Promise<void> {
  try {
    for (const cat of DEFAULT_CATEGORIES) {
      await setDoc(doc(db, 'categories', cat.categoryId), {
        ...cat,
        updatedAt: serverTimestamp(),
      });
    }
    await logAdminAction(adminUid, 'SEED_CATEGORIES', 'categories', 'all', 'Initialized 11 default gaming categories');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function upsertCategoryAsAdmin(cat: Omit<Category, 'updatedAt'>, adminUid: string): Promise<void> {
  try {
    await setDoc(doc(db, 'categories', cat.categoryId), {
      categoryId: cat.categoryId,
      name: cat.name.trim().slice(0, 80),
      nameBn: (cat.nameBn || '').trim().slice(0, 100),
      slug: slugify(cat.slug || cat.name),
      description: (cat.description || '').trim().slice(0, 300),
      orderIndex: Math.max(0, Math.min(500, Math.round(cat.orderIndex))),
      active: Boolean(cat.active),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(adminUid, 'UPSERT_CATEGORY', 'categories', cat.categoryId, cat.name);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${cat.categoryId}`);
  }
}

export async function deleteCategoryAsAdmin(categoryId: string, adminUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
    await logAdminAction(adminUid, 'DELETE_CATEGORY', 'categories', categoryId, 'Removed category');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function fetchActiveServices(): Promise<ServiceListing[]> {
  try {
    const q = query(collection(db, 'services'), where('status', '==', 'active'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ServiceListing);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }
}

export async function fetchSellerServices(sellerId: string): Promise<ServiceListing[]> {
  try {
    const q = query(collection(db, 'services'), where('sellerId', '==', sellerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ServiceListing);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }
}

export async function fetchAllServicesAsAdmin(): Promise<ServiceListing[]> {
  try {
    const snap = await getDocs(query(collection(db, 'services'), limit(100)));
    return snap.docs.map((d) => d.data() as ServiceListing);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }
}

export async function createOrUpdateService(
  sellerId: string,
  sellerName: string,
  existing: ServiceListing | null,
  input: {
    title: string;
    categoryId: string;
    categoryName: string;
    description: string;
    price: number;
    currency: 'INR' | 'USD';
    deliveryDays: number;
    revisionsLimit: number;
    packagesSummary: string;
    requirementsPrompt: string;
    skills: string[];
    coverImageUrl: string;
    status: 'draft' | 'pending_review' | 'active' | 'paused';
  },
): Promise<string> {
  const serviceId = existing ? existing.serviceId : generateSafeId('svc');
  const serviceRef = doc(db, 'services', serviceId);
  try {
    if (!existing) {
      await setDoc(serviceRef, {
        serviceId,
        sellerId,
        sellerName: sellerName.slice(0, 80),
        sellerVerified: false,
        title: input.title.trim().slice(0, 120),
        slug: `${slugify(input.title)}-${serviceId.slice(-6)}`,
        categoryId: input.categoryId,
        categoryName: input.categoryName.slice(0, 80),
        description: input.description.trim().slice(0, 3000),
        price: Number(input.price),
        currency: input.currency,
        deliveryDays: Math.round(input.deliveryDays),
        revisionsLimit: Math.round(input.revisionsLimit),
        packagesSummary: input.packagesSummary.trim().slice(0, 1200),
        requirementsPrompt: input.requirementsPrompt.trim().slice(0, 800),
        skills: input.skills.slice(0, 15),
        coverImageUrl: input.coverImageUrl.slice(0, 500),
        status: input.status,
        viewsCount: 0,
        ordersCount: 0,
        ratingAvg: 0,
        reviewCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(serviceRef, {
        sellerName: sellerName.slice(0, 80),
        title: input.title.trim().slice(0, 120),
        slug: existing.slug,
        categoryId: input.categoryId,
        categoryName: input.categoryName.slice(0, 80),
        description: input.description.trim().slice(0, 3000),
        price: Number(input.price),
        currency: input.currency,
        deliveryDays: Math.round(input.deliveryDays),
        revisionsLimit: Math.round(input.revisionsLimit),
        packagesSummary: input.packagesSummary.trim().slice(0, 1200),
        requirementsPrompt: input.requirementsPrompt.trim().slice(0, 800),
        skills: input.skills.slice(0, 15),
        coverImageUrl: input.coverImageUrl.slice(0, 500),
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    }
    return serviceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `services/${serviceId}`);
  }
}

export async function deleteService(serviceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${serviceId}`);
  }
}

export async function moderateServiceAsAdmin(
  serviceId: string,
  status: 'active' | 'rejected' | 'paused',
  moderationNote: string,
  sellerVerified: boolean,
  adminUid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'services', serviceId), {
      status,
      moderationNote: moderationNote.slice(0, 500),
      sellerVerified,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(adminUid, 'MODERATE_SERVICE', 'services', serviceId, `Set status=${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `services/${serviceId}`);
  }
}

export async function fetchSellerProfiles(): Promise<SellerProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'sellerProfiles'), limit(100)));
    return snap.docs.map((d) => d.data() as SellerProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sellerProfiles');
  }
}

export async function fetchSellerProfile(sellerId: string): Promise<SellerProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'sellerProfiles', sellerId));
    return snap.exists() ? (snap.data() as SellerProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `sellerProfiles/${sellerId}`);
  }
}

export async function saveSellerProfile(
  sellerId: string,
  existing: SellerProfile | null,
  input: {
    displayName: string;
    headline: string;
    bio: string;
    avatarUrl: string;
    coverUrl: string;
    skills: string[];
    categories: string[];
    availability: 'available' | 'busy' | 'vacation';
    portfolioLink: string;
    requestVerification?: boolean;
  },
): Promise<void> {
  const refDoc = doc(db, 'sellerProfiles', sellerId);
  try {
    const nextVerification = input.requestVerification
      ? 'pending'
      : existing?.verificationStatus === 'approved'
        ? 'unverified'
        : existing?.verificationStatus || 'unverified';

    if (!existing) {
      await setDoc(refDoc, {
        sellerId,
        displayName: input.displayName.trim().slice(0, 80),
        headline: input.headline.trim().slice(0, 120),
        bio: input.bio.trim().slice(0, 1500),
        avatarUrl: input.avatarUrl.slice(0, 500),
        coverUrl: input.coverUrl.slice(0, 500),
        skills: input.skills.slice(0, 20),
        categories: input.categories.slice(0, 12),
        availability: input.availability,
        verificationStatus: input.requestVerification ? 'pending' : 'unverified',
        portfolioLink: input.portfolioLink.trim().slice(0, 300),
        ratingAvg: 0,
        reviewCount: 0,
        completedOrdersCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(refDoc, {
        displayName: input.displayName.trim().slice(0, 80),
        headline: input.headline.trim().slice(0, 120),
        bio: input.bio.trim().slice(0, 1500),
        avatarUrl: input.avatarUrl.slice(0, 500),
        coverUrl: input.coverUrl.slice(0, 500),
        skills: input.skills.slice(0, 20),
        categories: input.categories.slice(0, 12),
        availability: input.availability,
        verificationStatus:
          existing.verificationStatus === 'approved' && !input.requestVerification
            ? 'pending'
            : nextVerification,
        portfolioLink: input.portfolioLink.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sellerProfiles/${sellerId}`);
  }
}

export async function verifySellerAsAdmin(
  sellerId: string,
  decision: 'approved' | 'rejected',
  note: string,
  adminUid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'sellerProfiles', sellerId), {
      verificationStatus: decision,
      verificationNote: note.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: sellerId,
      targetGroup: 'user',
      type: 'verification',
      title: decision === 'approved' ? 'Creator Verification Approved' : 'Verification Update',
      body: note || `Your creator verification status was updated to ${decision}.`,
      link: '/dashboard',
    });
    await logAdminAction(adminUid, 'VERIFY_SELLER', 'sellerProfiles', sellerId, `Decision: ${decision}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `sellerProfiles/${sellerId}`);
  }
}

export async function fetchPortfolios(sellerId?: string): Promise<PortfolioItem[]> {
  try {
    const q = sellerId
      ? query(collection(db, 'portfolios'), where('sellerId', '==', sellerId), limit(50))
      : query(collection(db, 'portfolios'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PortfolioItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'portfolios');
  }
}

export async function createPortfolioItem(
  sellerId: string,
  input: { title: string; description: string; serviceId?: string; mediaUrl: string; mediaType: 'image' | 'video' },
): Promise<string> {
  const portfolioId = generateSafeId('pf');
  try {
    await setDoc(doc(db, 'portfolios', portfolioId), {
      portfolioId,
      sellerId,
      serviceId: input.serviceId || '',
      title: input.title.trim().slice(0, 100),
      description: input.description.trim().slice(0, 800),
      mediaUrl: input.mediaUrl.slice(0, 500),
      mediaType: input.mediaType,
      createdAt: serverTimestamp(),
    });
    return portfolioId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `portfolios/${portfolioId}`);
  }
}

export async function deletePortfolioItem(portfolioId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'portfolios', portfolioId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `portfolios/${portfolioId}`);
  }
}

export async function uploadFileToStorage(path: string, file: File): Promise<string> {
  const storageRef = ref(storage, path);
  const snapshot = await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(snapshot.ref);
}

export async function fetchOrdersForUser(uid: string, role: 'customer' | 'seller'): Promise<Order[]> {
  try {
    const field = role === 'customer' ? 'customerId' : 'sellerId';
    const q = query(collection(db, 'orders'), where(field, '==', uid), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAllOrdersAsAdmin(): Promise<Order[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), limit(120)));
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function createOrder(input: {
  customerId: string;
  customerName: string;
  service: ServiceListing;
  agreedScope: string;
  requirements: string;
}): Promise<string> {
  const orderId = generateSafeId('ord');
  const deadlineDate = new Date(Date.now() + input.service.deliveryDays * 24 * 60 * 60 * 1000);
  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderId,
      customerId: input.customerId,
      customerName: input.customerName.slice(0, 80),
      sellerId: input.service.sellerId,
      sellerName: input.service.sellerName.slice(0, 80),
      serviceId: input.service.serviceId,
      serviceTitle: input.service.title.slice(0, 140),
      agreedPrice: input.service.price,
      currency: input.service.currency,
      agreedScope: input.agreedScope.trim().slice(0, 1500),
      requirements: input.requirements.trim().slice(0, 2000),
      deliveryDeadline: Timestamp.fromDate(deadlineDate),
      revisionsAllowed: input.service.revisionsLimit,
      revisionsUsed: 0,
      status: 'pending',
      paymentStatus: 'arrangement_pending',
      reviewSubmitted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: input.service.sellerId,
      targetGroup: 'user',
      type: 'order',
      title: 'New Order Request',
      body: `${input.customerName} requested "${input.service.title}"`,
      link: '/dashboard',
    });
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function updateOrderBySeller(
  orderId: string,
  customerId: string,
  updates: {
    status?: OrderStatus;
    deliveryNote?: string;
    deliveryAttachmentUrls?: string[];
    paymentStatus?: OrderPaymentStatus;
    submitted?: boolean;
  },
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.status) payload.status = updates.status;
    if (updates.deliveryNote !== undefined) payload.deliveryNote = updates.deliveryNote.slice(0, 1500);
    if (updates.deliveryAttachmentUrls !== undefined) payload.deliveryAttachmentUrls = updates.deliveryAttachmentUrls.slice(0, 10);
    if (updates.paymentStatus !== undefined) payload.paymentStatus = updates.paymentStatus;
    if (updates.submitted) payload.submittedAt = serverTimestamp();
    await updateDoc(doc(db, 'orders', orderId), payload);
    if (updates.status) {
      await createNotification({
        userId: customerId,
        targetGroup: 'user',
        type: 'order',
        title: `Order ${updates.status.replace('_', ' ')}`,
        body: `Order ${orderId} status changed to ${updates.status.replace('_', ' ')}.`,
        link: '/dashboard',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function updateOrderByCustomer(
  orderId: string,
  sellerId: string,
  updates: {
    status?: OrderStatus;
    revisionNote?: string;
    revisionsUsed?: number;
    cancellationReason?: string;
    paymentStatus?: OrderPaymentStatus;
    completed?: boolean;
    reviewSubmitted?: boolean;
  },
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.status) payload.status = updates.status;
    if (updates.revisionNote !== undefined) payload.revisionNote = updates.revisionNote.slice(0, 1000);
    if (updates.revisionsUsed !== undefined) payload.revisionsUsed = updates.revisionsUsed;
    if (updates.cancellationReason !== undefined) payload.cancellationReason = updates.cancellationReason.slice(0, 500);
    if (updates.paymentStatus !== undefined) payload.paymentStatus = updates.paymentStatus;
    if (updates.completed) payload.completedAt = serverTimestamp();
    if (updates.reviewSubmitted !== undefined) payload.reviewSubmitted = updates.reviewSubmitted;
    await updateDoc(doc(db, 'orders', orderId), payload);
    if (updates.status) {
      await createNotification({
        userId: sellerId,
        targetGroup: 'user',
        type: 'order',
        title: `Order ${updates.status.replace('_', ' ')}`,
        body: `Customer updated order ${orderId} to ${updates.status.replace('_', ' ')}.`,
        link: '/dashboard',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function sendOrderMessage(
  orderId: string,
  senderId: string,
  senderName: string,
  text: string,
  attachmentUrl?: string,
  attachmentName?: string,
): Promise<void> {
  const messageId = generateSafeId('msg');
  try {
    await setDoc(doc(db, 'orders', orderId, 'messages', messageId), {
      messageId,
      parentId: orderId,
      senderId,
      senderName: senderName.slice(0, 80),
      text: text.trim().slice(0, 2000),
      attachmentUrl: (attachmentUrl || '').slice(0, 500),
      attachmentName: (attachmentName || '').slice(0, 120),
      readBy: [senderId],
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}/messages/${messageId}`);
  }
}

export async function fetchOrderMessages(orderId: string): Promise<ChatMessage[]> {
  try {
    const q = query(collection(db, 'orders', orderId, 'messages'), orderBy('createdAt', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatMessage);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `orders/${orderId}/messages`);
  }
}

export async function startOrGetConversation(
  userA: { uid: string; name: string },
  userB: { uid: string; name: string },
): Promise<string> {
  const sorted = [userA.uid, userB.uid].sort();
  const conversationId = `conv_${sorted[0]}_${sorted[1]}`.slice(0, 128);
  const convRef = doc(db, 'conversations', conversationId);
  try {
    const snap = await getDoc(convRef);
    if (!snap.exists()) {
      await setDoc(convRef, {
        conversationId,
        participantIds: sorted,
        participantNames: { [userA.uid]: userA.name, [userB.uid]: userB.name },
        lastMessage: '',
        updatedAt: serverTimestamp(),
      });
    }
    return conversationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${conversationId}`);
  }
}

export async function fetchUserConversations(uid: string): Promise<Conversation[]> {
  try {
    const q = query(collection(db, 'conversations'), where('participantIds', 'array-contains', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Conversation);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'conversations');
  }
}

export async function sendDirectMessage(
  conversationId: string,
  senderId: string,
  senderName: string,
  text: string,
  participantIds: [string, string],
  participantNames: Record<string, string>,
): Promise<void> {
  const messageId = generateSafeId('dmsg');
  try {
    await setDoc(doc(db, 'conversations', conversationId, 'messages', messageId), {
      messageId,
      parentId: conversationId,
      senderId,
      senderName: senderName.slice(0, 80),
      text: text.trim().slice(0, 2000),
      readBy: [senderId],
      createdAt: serverTimestamp(),
    });
    await setDoc(
      doc(db, 'conversations', conversationId),
      {
        conversationId,
        participantIds,
        participantNames,
        lastMessage: text.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `conversations/${conversationId}/messages/${messageId}`);
  }
}

export async function fetchDirectMessages(conversationId: string): Promise<ChatMessage[]> {
  try {
    const q = query(collection(db, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatMessage);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `conversations/${conversationId}/messages`);
  }
}

export async function submitVerifiedReview(input: {
  order: Order;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const reviewId = generateSafeId('rev');
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      reviewId,
      orderId: input.order.orderId,
      serviceId: input.order.serviceId,
      sellerId: input.order.sellerId,
      customerId: input.customerId,
      customerName: input.customerName.slice(0, 80),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      comment: input.comment.trim().slice(0, 1500),
      moderationStatus: 'visible',
      createdAt: serverTimestamp(),
    });
    await updateOrderByCustomer(input.order.orderId, input.order.sellerId, {
      reviewSubmitted: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

export async function fetchVisibleReviews(filter?: { serviceId?: string; sellerId?: string }): Promise<Review[]> {
  try {
    let q = query(collection(db, 'reviews'), where('moderationStatus', '==', 'visible'), limit(60));
    if (filter?.serviceId) {
      q = query(
        collection(db, 'reviews'),
        where('moderationStatus', '==', 'visible'),
        where('serviceId', '==', filter.serviceId),
        limit(40),
      );
    } else if (filter?.sellerId) {
      q = query(
        collection(db, 'reviews'),
        where('moderationStatus', '==', 'visible'),
        where('sellerId', '==', filter.sellerId),
        limit(40),
      );
    }
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Review);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function fetchAllReviewsAsAdmin(): Promise<Review[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), limit(100)));
    return snap.docs.map((d) => d.data() as Review);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function replyToReviewAsSeller(reviewId: string, replyText: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      sellerReply: replyText.trim().slice(0, 1000),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function moderateReviewAsAdmin(
  reviewId: string,
  moderationStatus: 'visible' | 'flagged' | 'removed',
  adminUid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), { moderationStatus });
    await logAdminAction(adminUid, 'MODERATE_REVIEW', 'reviews', reviewId, `Status=${moderationStatus}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function createCustomRequest(
  customerId: string,
  customerName: string,
  input: { title: string; categoryId: string; description: string; budget: number; currency: 'INR' | 'USD'; deliveryDays: number },
): Promise<void> {
  const requestId = generateSafeId('req');
  try {
    await setDoc(doc(db, 'customRequests', requestId), {
      requestId,
      customerId,
      customerName: customerName.slice(0, 80),
      title: input.title.trim().slice(0, 120),
      categoryId: input.categoryId,
      description: input.description.trim().slice(0, 2000),
      budget: Number(input.budget),
      currency: input.currency,
      deliveryDays: Math.round(input.deliveryDays),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `customRequests/${requestId}`);
  }
}

export async function fetchCustomRequests(): Promise<CustomRequest[]> {
  try {
    const snap = await getDocs(query(collection(db, 'customRequests'), limit(50)));
    return snap.docs.map((d) => d.data() as CustomRequest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customRequests');
  }
}

export async function createNotification(input: {
  userId: string;
  targetGroup: 'user' | 'all' | 'sellers' | 'customers';
  type: AppNotification['type'];
  title: string;
  body: string;
  link?: string;
}): Promise<void> {
  const notificationId = generateSafeId('notif');
  try {
    await setDoc(doc(db, 'notifications', notificationId), {
      notificationId,
      userId: input.userId,
      targetGroup: input.targetGroup,
      type: input.type,
      title: input.title.slice(0, 120),
      body: input.body.slice(0, 600),
      link: (input.link || '').slice(0, 200),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notificationId}`);
  }
}

export async function fetchNotificationsForUser(uid: string): Promise<AppNotification[]> {
  try {
    const q1 = query(collection(db, 'notifications'), where('userId', '==', uid), limit(30));
    const q2 = query(collection(db, 'notifications'), where('targetGroup', 'in', ['all', 'sellers', 'customers']), limit(20));
    const [s1, s2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    const map = new Map<string, AppNotification>();
    s1.docs.forEach((d) => map.set(d.id, d.data() as AppNotification));
    s2.docs.forEach((d) => map.set(d.id, d.data() as AppNotification));
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function createSupportTicket(
  userId: string,
  userName: string,
  input: { category: SupportTicket['category']; subject: string; description: string },
): Promise<void> {
  const ticketId = generateSafeId('tkt');
  try {
    await setDoc(doc(db, 'supportTickets', ticketId), {
      ticketId,
      userId,
      userName: userName.slice(0, 80),
      category: input.category,
      subject: input.subject.trim().slice(0, 140),
      description: input.description.trim().slice(0, 2500),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `supportTickets/${ticketId}`);
  }
}

export async function fetchSupportTickets(uid: string, asAdmin: boolean): Promise<SupportTicket[]> {
  try {
    const q = asAdmin
      ? query(collection(db, 'supportTickets'), limit(80))
      : query(collection(db, 'supportTickets'), where('userId', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SupportTicket);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'supportTickets');
  }
}

export async function resolveSupportTicketAsAdmin(
  ticketId: string,
  status: SupportTicket['status'],
  adminResponse: string,
  ticketOwnerUid: string,
  adminUid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status,
      adminResponse: adminResponse.slice(0, 1500),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: ticketOwnerUid,
      targetGroup: 'user',
      type: 'support',
      title: `Support Ticket ${status}`,
      body: adminResponse.slice(0, 200) || `Ticket ${ticketId} updated.`,
      link: '/support',
    });
    await logAdminAction(adminUid, 'UPDATE_SUPPORT_TICKET', 'supportTickets', ticketId, `Status=${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}

export async function openOrderDispute(input: {
  order: Order;
  openedBy: string;
  reason: string;
  evidenceNote: string;
}): Promise<void> {
  const disputeId = generateSafeId('dsp');
  try {
    await setDoc(doc(db, 'disputes', disputeId), {
      disputeId,
      orderId: input.order.orderId,
      openedBy: input.openedBy,
      customerId: input.order.customerId,
      sellerId: input.order.sellerId,
      reason: input.reason.trim().slice(0, 1500),
      evidenceNote: input.evidenceNote.trim().slice(0, 1500),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'orders', input.order.orderId), {
      status: 'disputed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `disputes/${disputeId}`);
  }
}

export async function fetchDisputes(uid: string, asAdmin: boolean): Promise<Dispute[]> {
  try {
    if (asAdmin) {
      const snap = await getDocs(query(collection(db, 'disputes'), limit(80)));
      return snap.docs.map((d) => d.data() as Dispute);
    }
    const q1 = query(collection(db, 'disputes'), where('customerId', '==', uid), limit(30));
    const q2 = query(collection(db, 'disputes'), where('sellerId', '==', uid), limit(30));
    const [s1, s2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    const map = new Map<string, Dispute>();
    s1.docs.forEach((d) => map.set(d.id, d.data() as Dispute));
    s2.docs.forEach((d) => map.set(d.id, d.data() as Dispute));
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'disputes');
  }
}

export async function resolveDisputeAsAdmin(
  disputeId: string,
  orderId: string,
  status: Dispute['status'],
  resolutionNote: string,
  nextOrderStatus: 'completed' | 'cancelled' | null,
  adminUid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'disputes', disputeId), {
      status,
      resolutionNote: resolutionNote.slice(0, 1500),
      updatedAt: serverTimestamp(),
    });
    if (nextOrderStatus) {
      await updateDoc(doc(db, 'orders', orderId), {
        status: nextOrderStatus,
        updatedAt: serverTimestamp(),
      });
    }
    await logAdminAction(adminUid, 'RESOLVE_DISPUTE', 'disputes', disputeId, `Status=${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `disputes/${disputeId}`);
  }
}

export async function submitAbuseReport(
  reporterId: string,
  targetType: ReportItem['targetType'],
  targetId: string,
  reason: string,
): Promise<void> {
  const reportId = generateSafeId('rep');
  try {
    await setDoc(doc(db, 'reports', reportId), {
      reportId,
      reporterId,
      targetType,
      targetId: targetId.slice(0, 128),
      reason: reason.trim().slice(0, 1000),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportId}`);
  }
}

export async function fetchAllReportsAsAdmin(): Promise<ReportItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(80)));
    return snap.docs.map((d) => d.data() as ReportItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function updateReportAsAdmin(
  reportId: string,
  status: ReportItem['status'],
  adminNote: string,
  adminUid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNote: adminNote.slice(0, 800),
    });
    await logAdminAction(adminUid, 'UPDATE_REPORT', 'reports', reportId, `Status=${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function fetchAllUsersAsAdmin(): Promise<UserPublic[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(120)));
    return snap.docs.map((d) => d.data() as UserPublic);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserAccountStatusAsAdmin(
  targetUid: string,
  accountStatus: 'active' | 'suspended',
  role: UserRole,
  adminUid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      accountStatus,
      role,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(adminUid, 'UPDATE_USER_STATUS', 'users', targetUid, `Status=${accountStatus}, Role=${role}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function fetchAdminMembers(): Promise<AdminMember[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => d.data() as AdminMember);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function grantStaffAdmin(
  targetUid: string,
  email: string,
  permissions: string[],
  grantedByUid: string,
): Promise<void> {
  try {
    await setDoc(doc(db, 'admins', targetUid), {
      uid: targetUid,
      email: email.slice(0, 160),
      tier: 'staff_admin',
      permissions: permissions.slice(0, 20),
      grantedBy: grantedByUid,
      createdAt: serverTimestamp(),
    });
    await logAdminAction(grantedByUid, 'GRANT_STAFF_ADMIN', 'admins', targetUid, `Granted staff permissions to ${email}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${targetUid}`);
  }
}

export async function revokeStaffAdmin(targetUid: string, superAdminUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
    await logAdminAction(superAdminUid, 'REVOKE_STAFF_ADMIN', 'admins', targetUid, 'Revoked staff admin access');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${targetUid}`);
  }
}

export async function saveCampaignAsAdmin(
  campaign: Omit<MarketingCampaign, 'campaignId' | 'createdAt'>,
  existingId?: string,
): Promise<string> {
  const campaignId = existingId || generateSafeId('cmp');
  try {
    await setDoc(doc(db, 'campaigns', campaignId), {
      campaignId,
      title: campaign.title.slice(0, 120),
      channel: campaign.channel,
      contentType: (campaign.contentType || '').slice(0, 80),
      caption: campaign.caption.slice(0, 2500),
      hashtags: (campaign.hashtags || []).slice(0, 30),
      status: campaign.status,
      createdBy: campaign.createdBy,
      createdAt: serverTimestamp(),
    });
    return campaignId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `campaigns/${campaignId}`);
  }
}

export async function fetchCampaignsAsAdmin(): Promise<MarketingCampaign[]> {
  try {
    const snap = await getDocs(query(collection(db, 'campaigns'), limit(60)));
    return snap.docs.map((d) => d.data() as MarketingCampaign);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'campaigns');
  }
}

export async function fetchReferralsForUser(uid: string): Promise<ReferralRecord[]> {
  try {
    const q = query(collection(db, 'referralRecords'), where('referrerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ReferralRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'referralRecords');
  }
}

export async function fetchAdminLogs(): Promise<AdminLog[]> {
  try {
    const snap = await getDocs(query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(80)));
    return snap.docs.map((d) => d.data() as AdminLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adminLogs');
  }
}

export async function logAdminAction(
  adminUid: string,
  action: string,
  targetType: string,
  targetId: string,
  details: string,
): Promise<void> {
  const logId = generateSafeId('log');
  try {
    await setDoc(doc(db, 'adminLogs', logId), {
      logId,
      adminUid,
      action: action.slice(0, 120),
      targetType: targetType.slice(0, 60),
      targetId: targetId.slice(0, 128),
      details: details.slice(0, 800),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not append admin log:', err);
  }
}
