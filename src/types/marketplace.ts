export type UserRole = 'customer' | 'seller' | 'admin';
export type AccountStatus = 'active' | 'suspended';
export type AppLanguage = 'en' | 'bn';

export interface UserPublic {
  uid: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  preferredLanguage: AppLanguage;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivate {
  uid: string;
  email: string;
  phone?: string;
  wishlistIds?: string[];
  recentlyViewedIds?: string[];
  blockedUserIds?: string[];
  notifyOrders?: boolean;
  notifyMessages?: boolean;
  notifyAnnouncements?: boolean;
  referralCode?: string;
  referredBy?: string;
  updatedAt?: unknown;
}

export interface AdminMember {
  uid: string;
  email: string;
  tier: 'super_admin' | 'staff_admin';
  permissions: string[];
  grantedBy: string;
  createdAt?: unknown;
}

export type SellerAvailability = 'available' | 'busy' | 'vacation';
export type VerificationStatus = 'unverified' | 'pending' | 'approved' | 'rejected';

export interface SellerProfile {
  sellerId: string;
  displayName: string;
  headline?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  skills?: string[];
  categories?: string[];
  availability: SellerAvailability;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  portfolioLink?: string;
  ratingAvg: number;
  reviewCount: number;
  completedOrdersCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  categoryId: string;
  name: string;
  nameBn?: string;
  slug: string;
  description?: string;
  orderIndex: number;
  active: boolean;
  updatedAt?: unknown;
}

export type ServiceStatus = 'draft' | 'pending_review' | 'active' | 'rejected' | 'paused';
export type CurrencyCode = 'INR' | 'USD';

export interface ServiceListing {
  serviceId: string;
  sellerId: string;
  sellerName: string;
  sellerVerified: boolean;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  currency: CurrencyCode;
  deliveryDays: number;
  revisionsLimit: number;
  packagesSummary?: string;
  requirementsPrompt?: string;
  skills?: string[];
  coverImageUrl?: string;
  status: ServiceStatus;
  moderationNote?: string;
  viewsCount: number;
  ordersCount: number;
  ratingAvg: number;
  reviewCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PortfolioItem {
  portfolioId: string;
  sellerId: string;
  serviceId?: string;
  title: string;
  description?: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAt?: unknown;
}

export interface CustomRequest {
  requestId: string;
  customerId: string;
  customerName: string;
  title: string;
  categoryId: string;
  description: string;
  budget: number;
  currency: CurrencyCode;
  deliveryDays: number;
  status: 'open' | 'assigned' | 'closed';
  createdAt?: unknown;
}

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'in_progress'
  | 'submitted'
  | 'revision_requested'
  | 'completed'
  | 'cancelled'
  | 'disputed';

export type OrderPaymentStatus =
  | 'not_applicable'
  | 'arrangement_pending'
  | 'seller_reported_received'
  | 'customer_confirmed'
  | 'disputed';

export interface Order {
  orderId: string;
  customerId: string;
  customerName: string;
  sellerId: string;
  sellerName: string;
  serviceId: string;
  serviceTitle: string;
  agreedPrice: number;
  currency: CurrencyCode;
  agreedScope: string;
  requirements: string;
  deliveryDeadline: unknown;
  revisionsAllowed: number;
  revisionsUsed: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  deliveryNote?: string;
  deliveryAttachmentUrls?: string[];
  revisionNote?: string;
  cancellationReason?: string;
  reviewSubmitted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  submittedAt?: unknown;
  completedAt?: unknown;
}

export interface ChatMessage {
  messageId: string;
  parentId: string;
  senderId: string;
  senderName: string;
  text: string;
  attachmentUrl?: string;
  attachmentName?: string;
  readBy?: string[];
  createdAt?: unknown;
}

export interface Conversation {
  conversationId: string;
  participantIds: [string, string];
  participantNames: Record<string, string>;
  lastMessage: string;
  updatedAt?: unknown;
}

export interface Review {
  reviewId: string;
  orderId: string;
  serviceId: string;
  sellerId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  sellerReply?: string;
  moderationStatus: 'visible' | 'flagged' | 'removed';
  createdAt?: unknown;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  targetGroup: 'user' | 'all' | 'sellers' | 'customers';
  type: 'order' | 'message' | 'verification' | 'review' | 'support' | 'announcement';
  title: string;
  body: string;
  link?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface SupportTicket {
  ticketId: string;
  userId: string;
  userName: string;
  category: 'general' | 'order_help' | 'account_appeal' | 'technical' | 'safety';
  subject: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  adminResponse?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Dispute {
  disputeId: string;
  orderId: string;
  openedBy: string;
  customerId: string;
  sellerId: string;
  reason: string;
  evidenceNote?: string;
  status: 'open' | 'investigating' | 'resolved';
  resolutionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReportItem {
  reportId: string;
  reporterId: string;
  targetType: 'service' | 'portfolio' | 'review' | 'message' | 'user';
  targetId: string;
  reason: string;
  status: 'pending' | 'reviewed' | 'action_taken' | 'dismissed';
  adminNote?: string;
  createdAt?: unknown;
}

export interface MarketingCampaign {
  campaignId: string;
  title: string;
  channel: 'facebook' | 'instagram' | 'youtube' | 'telegram' | 'seo';
  contentType?: string;
  caption: string;
  hashtags?: string[];
  status: 'draft' | 'approved' | 'scheduled' | 'published';
  createdBy: string;
  createdAt?: unknown;
}

export interface ReferralRecord {
  referralId: string;
  referrerUid: string;
  referredUid?: string;
  sourcePath?: string;
  createdAt?: unknown;
}

export interface AdminLog {
  logId: string;
  adminUid: string;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: string;
  createdAt?: unknown;
}

export interface PlatformSettings {
  paymentsEnabled: boolean;
  commissionEnabled: boolean;
  commissionRate: number;
  membershipsEnabled: boolean;
  featuredListingsEnabled: boolean;
  advertisementsEnabled: boolean;
  platformFeesEnabled: boolean;
  paidPromotionsEnabled: boolean;
  referralRewardsEnabled: boolean;
  announcementBanner?: string;
  promoHeadline?: string;
  promoSubtext?: string;
  featuredCategoryIds?: string[];
  featuredSellerIds?: string[];
  productionDomain?: string;
  searchConsoleToken?: string;
  updatedAt?: unknown;
}
