# FRAGZIVO Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **Identity & Privilege Invariant**: A user cannot self-assign `role: "admin"` or `accountStatus: "suspended"` during registration, nor escalate their own `role` or `emailVerified` status on update. Only Super Admin (`ratankundu8654@gmail.com` or `hi9256996@gmail.com` with `email_verified == true`) can manage `/admins/{uid}`.
2. **PII Isolation Invariant**: Private PII (`email`, `phone`, `wishlistIds`, `blockedUserIds`) is stored in `/users/{uid}/private/info` and is readable/writable strictly by the owning `uid` or verified admins.
3. **Email Verification Invariant**: All marketplace mutations (service creation, order creation, messaging, reviews, reports, support tickets) require `request.auth != null && request.auth.token.email_verified == true`.
4. **Seller Ownership & Moderation Invariant**: Services and portfolios can only be created or modified by the authenticated `sellerId == request.auth.uid` (or admin), and sellers cannot self-approve `sellerVerified` or override `viewsCount`/`ordersCount`/`ratingAvg` on services.
5. **Order Lifecycle & Payment Decoupling Invariant**: Orders must reference an existing `serviceId`, enforce `customerId == request.auth.uid`, forbid creating an order where `customerId == sellerId`, and separate `status` from `paymentStatus`. Terminal order states (`completed`, `rejected`, `cancelled`) lock against non-admin mutations.
6. **Master Gate Chat Invariant**: Messages inside `/orders/{orderId}/messages/{messageId}` require reading the parent `/orders/{orderId}` document and verifying `request.auth.uid == order.customerId || request.auth.uid == order.sellerId || isAdmin()`.
7. **Verified-Order Review Invariant**: A review in `/reviews/{reviewId}` can only be created if the referenced `/orders/{orderId}` exists, `order.customerId == request.auth.uid`, and `order.status == "completed"`.
8. **Phase 1 Monetization Lock**: Non-admins cannot read or modify `/campaigns`, `/adminLogs`, or `/platformSettings` write fields.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Admin Self-Promotion on Signup**: `POST /users/{uid}` with `{ uid, displayName: "Attacker", role: "admin", accountStatus: "active" }` -> MUST return `PERMISSION_DENIED`.
2. **Shadow Field Injection on Service**: `CREATE /services/{id}` with valid fields + `isFeaturedPaid: true` -> MUST return `PERMISSION_DENIED` (`hasOnly` check).
3. **Unverified Email Spoof**: Request with `auth.token.email = "ratankundu8654@gmail.com"`, `email_verified = false` -> MUST return `PERMISSION_DENIED`.
4. **PII Blanket Read**: Non-owner authenticated user reading `/users/{otherUid}/private/info` -> MUST return `PERMISSION_DENIED`.
5. **ID Poisoning**: Document ID of 500 characters or containing `../$bad` -> MUST return `PERMISSION_DENIED` (`isValidId`).
6. **Self-Order Fraud**: Customer creating `/orders/{id}` where `customerId == sellerId` -> MUST return `PERMISSION_DENIED`.
7. **Fake Review Injection**: User creating `/reviews/{id}` referencing a `pending` order or someone else's order -> MUST return `PERMISSION_DENIED`.
8. **Cross-User Chat Snoop**: Third-party user reading or writing `/orders/{orderId}/messages/{msgId}` -> MUST return `PERMISSION_DENIED`.
9. **Terminal Order Tampering**: Seller updating an order after `status == "completed"` to revert it -> MUST return `PERMISSION_DENIED`.
10. **Customer Price Tampering**: Customer updating `agreedPrice` on an existing `/orders/{id}` -> MUST return `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)`).
11. **Seller Self-Verification**: Seller updating `/sellerProfiles/{uid}` with `verificationStatus: "approved"` -> MUST return `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Creating a document with backdated `createdAt != request.time` -> MUST return `PERMISSION_DENIED`.
