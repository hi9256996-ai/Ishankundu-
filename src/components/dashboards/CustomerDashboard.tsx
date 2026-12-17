import React, { useEffect, useState } from 'react';
import { Bell, Bookmark, CheckCircle, Clock, MessageSquare, Package, PlusCircle, Settings, Star } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { ChatMessage, Conversation, CustomRequest, Order, ReferralRecord } from '../../types/marketplace';
import {
  createCustomRequest,
  fetchCustomRequests,
  fetchDirectMessages,
  fetchOrdersForUser,
  fetchReferralsForUser,
  fetchUserConversations,
  markNotificationRead,
  openOrderDispute,
  sendDirectMessage,
  submitVerifiedReview,
  updateOrderByCustomer,
  updateUserPrivateSettings,
  updateUserProfileFields,
} from '../../services/firestoreService';
import {
  formatPrice,
  getOrderDeadlineState,
  PAYMENT_STATUS_LABELS,
  toMillis,
} from '../../utils/marketplace';
import { OrderChatPanel } from '../OrderChatPanel';
import { ServiceCard } from '../ServiceCard';

type Tab = 'orders' | 'wishlist' | 'requests' | 'messages' | 'notifications' | 'settings';

export const CustomerDashboard: React.FC = () => {
  const {
    firebaseUser,
    userPublic,
    userPrivate,
    services,
    sellersById,
    categories,
    notifications,
    refreshNotifications,
    language,
    setLanguage,
    reducedMotion,
    setReducedMotion,
    resendVerificationEmail,
    sendPasswordReset,
    navigate,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const [revisionOrderId, setRevisionOrderId] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [disputeOrderId, setDisputeOrderId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [reqTitle, setReqTitle] = useState('');
  const [reqCategoryId, setReqCategoryId] = useState(categories[0]?.categoryId || 'gaming-video-editing');
  const [reqDesc, setReqDesc] = useState('');
  const [reqBudget, setReqBudget] = useState('500');
  const [reqDays, setReqDays] = useState('3');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [convMessages, setConvMessages] = useState<ChatMessage[]>([]);
  const [dmText, setDmText] = useState('');

  const [displayName, setDisplayName] = useState(userPublic?.displayName || '');
  const [phone, setPhone] = useState(userPrivate?.phone || '');
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);

  const loadOrders = async () => {
    if (!firebaseUser) return;
    setLoadingOrders(true);
    try {
      const list = await fetchOrdersForUser(firebaseUser.uid, 'customer');
      list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setOrders(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOrders(false);
    }
  };

  const loadExtras = async () => {
    if (!firebaseUser) return;
    try {
      const [reqs, convs, refs] = await Promise.all([
        fetchCustomRequests(),
        fetchUserConversations(firebaseUser.uid),
        fetchReferralsForUser(firebaseUser.uid),
      ]);
      setCustomRequests(reqs.filter((r) => r.customerId === firebaseUser.uid));
      setConversations(convs);
      setReferrals(refs);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadOrders();
    loadExtras();
  }, [firebaseUser]);

  useEffect(() => {
    setDisplayName(userPublic?.displayName || '');
    setPhone(userPrivate?.phone || '');
  }, [userPublic, userPrivate]);

  const openConversation = async (conv: Conversation) => {
    setActiveConv(conv);
    const msgs = await fetchDirectMessages(conv.conversationId);
    setConvMessages(msgs);
  };

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userPublic || !activeConv || !dmText.trim()) return;
    await sendDirectMessage(
      activeConv.conversationId,
      firebaseUser.uid,
      userPublic.displayName,
      dmText,
      activeConv.participantIds,
      activeConv.participantNames,
    );
    setDmText('');
    const msgs = await fetchDirectMessages(activeConv.conversationId);
    setConvMessages(msgs);
  };

  const handleApproveOrder = async (order: Order) => {
    await updateOrderByCustomer(order.orderId, order.sellerId, {
      status: 'completed',
      completed: true,
    });
    showToast('success', 'Order marked as completed! You can now submit a verified review.');
    await loadOrders();
  };

  const handleCancelOrder = async (order: Order) => {
    await updateOrderByCustomer(order.orderId, order.sellerId, {
      status: 'cancelled',
      cancellationReason: 'Cancelled by customer prior to completion.',
    });
    showToast('info', 'Order cancelled.');
    await loadOrders();
  };

  const handleSubmitRevision = async (order: Order) => {
    if (order.revisionsUsed >= order.revisionsAllowed) {
      showToast('error', 'Revision limit reached for this order.');
      return;
    }
    if (revisionNote.trim().length < 4) {
      showToast('error', 'Describe the requested revision clearly.');
      return;
    }
    await updateOrderByCustomer(order.orderId, order.sellerId, {
      status: 'revision_requested',
      revisionNote: revisionNote.trim(),
      revisionsUsed: order.revisionsUsed + 1,
    });
    setRevisionOrderId(null);
    setRevisionNote('');
    showToast('success', 'Revision request sent to creator.');
    await loadOrders();
  };

  const handleSubmitReview = async (order: Order) => {
    if (!firebaseUser || !userPublic) return;
    if (reviewComment.trim().length < 5) {
      showToast('error', 'Review comment must be at least 5 characters.');
      return;
    }
    await submitVerifiedReview({
      order,
      customerId: firebaseUser.uid,
      customerName: userPublic.displayName,
      rating: reviewRating,
      comment: reviewComment,
    });
    setReviewOrderId(null);
    setReviewComment('');
    showToast('success', 'Verified review published!');
    await loadOrders();
  };

  const handleOpenDispute = async (order: Order) => {
    if (!firebaseUser || disputeReason.trim().length < 5) {
      showToast('error', 'Provide a clear dispute reason.');
      return;
    }
    await openOrderDispute({
      order,
      openedBy: firebaseUser.uid,
      reason: disputeReason,
      evidenceNote: `Opened by customer ${userPublic?.displayName || ''}`,
    });
    setDisputeOrderId(null);
    setDisputeReason('');
    showToast('info', 'Dispute opened for administrator review.');
    await loadOrders();
  };

  const handleCreateCustomRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userPublic) return;
    if (!firebaseUser.emailVerified) {
      showToast('error', 'Verify your email before posting custom requests.');
      return;
    }
    await createCustomRequest(firebaseUser.uid, userPublic.displayName, {
      title: reqTitle,
      categoryId: reqCategoryId,
      description: reqDesc,
      budget: Number(reqBudget) || 500,
      currency: 'INR',
      deliveryDays: Number(reqDays) || 3,
    });
    setReqTitle('');
    setReqDesc('');
    showToast('success', 'Custom request published for creators.');
    await loadExtras();
  };

  const wishlistServices = services.filter((s) => userPrivate?.wishlistIds?.includes(s.serviceId));
  const recentServices = services.filter((s) => userPrivate?.recentlyViewedIds?.includes(s.serviceId));

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'orders', label: `Orders (${orders.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'wishlist', label: `Saved (${wishlistServices.length})`, icon: <Bookmark className="w-4 h-4" /> },
    { id: 'requests', label: 'Custom Requests', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'notifications', label: `Alerts (${notifications.filter((n) => !n.read).length})`, icon: <Bell className="w-4 h-4" /> },
    { id: 'settings', label: 'Account', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? 'bg-violet-600 text-white'
                : 'border border-white/10 bg-[#0D1322] text-slate-300 hover:text-white'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Your Orders & Tracking</h2>
            <button type="button" onClick={loadOrders} className="text-xs text-cyan-300 hover:underline">
              Refresh
            </button>
          </div>

          {loadingOrders ? (
            <p className="text-sm text-slate-400">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-8 text-center space-y-3">
              <p className="text-sm text-slate-300">You have not placed any orders yet.</p>
              <button
                type="button"
                onClick={() => navigate('explore')}
                className="px-4 py-2 rounded-xl bg-violet-600 text-xs font-semibold text-white"
              >
                Explore Creator Services
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const deadlineState = getOrderDeadlineState(toMillis(order.deliveryDeadline), order.status);
                const deadlineStr = toMillis(order.deliveryDeadline)
                  ? new Date(toMillis(order.deliveryDeadline)).toLocaleDateString()
                  : 'TBD';
                return (
                  <article key={order.orderId} className="rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono text-slate-400 tabular-nums">
                          {order.orderId} · Creator: {order.sellerName}
                        </div>
                        <h3 className="text-base font-bold text-white mt-0.5">{order.serviceTitle}</h3>
                      </div>
                      <div className="text-left sm:text-right">
                        <div className="font-mono text-base font-bold text-white tabular-nums">
                          {formatPrice(order.agreedPrice, order.currency)}
                        </div>
                        <div className="text-xs text-cyan-300 uppercase font-semibold">
                          Order: {order.status.replace('_', ' ')}
                        </div>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3 text-xs bg-[#060913] rounded-xl p-3 border border-white/10">
                      <div>
                        <span className="text-slate-400 block">Delivery Deadline</span>
                        <span className={`font-semibold inline-flex items-center gap-1 ${deadlineState === 'overdue' ? 'text-rose-400' : deadlineState === 'due_soon' ? 'text-amber-300' : 'text-slate-200'}`}>
                          <Clock className="w-3.5 h-3.5" />
                          <span>{deadlineStr} ({deadlineState.replace('_', ' ')})</span>
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Revisions Used</span>
                        <span className="font-mono text-slate-200 tabular-nums">
                          {order.revisionsUsed} / {order.revisionsAllowed}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Direct Payment Status</span>
                        <span className="text-slate-200 font-medium">
                          {PAYMENT_STATUS_LABELS[order.paymentStatus]?.[language] || order.paymentStatus}
                        </span>
                      </div>
                    </div>

                    {order.deliveryNote && (
                      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-200 space-y-1">
                        <div className="font-semibold">Creator Delivery Submission:</div>
                        <p>{order.deliveryNote}</p>
                        {order.deliveryAttachmentUrls?.map((url, idx) => (
                          <a key={url} href={url} target="_blank" rel="noreferrer" className="block text-cyan-300 underline">
                            Download Delivery File #{idx + 1}
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedOrderId(expandedOrderId === order.orderId ? null : order.orderId)}
                        className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-white hover:bg-white/5"
                      >
                        {expandedOrderId === order.orderId ? 'Hide Order Chat' : 'Open Order Chat'}
                      </button>

                      {order.status === 'submitted' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApproveOrder(order)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white inline-flex items-center gap-1"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Approve & Complete</span>
                          </button>
                          {order.revisionsUsed < order.revisionsAllowed && (
                            <button
                              type="button"
                              onClick={() => setRevisionOrderId(order.orderId)}
                              className="px-3 py-1.5 rounded-lg border border-amber-400/40 text-xs font-semibold text-amber-300"
                            >
                              Request Revision
                            </button>
                          )}
                        </>
                      )}

                      {order.status === 'completed' && !order.reviewSubmitted && (
                        <button
                          type="button"
                          onClick={() => setReviewOrderId(order.orderId)}
                          className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>Leave Verified Review</span>
                        </button>
                      )}

                      {order.paymentStatus !== 'customer_confirmed' && order.status !== 'rejected' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateOrderByCustomer(order.orderId, order.sellerId, {
                              paymentStatus: 'customer_confirmed',
                            });
                            showToast('success', 'Recorded that you confirmed direct payment.');
                            await loadOrders();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-cyan-400/30 text-xs text-cyan-300"
                        >
                          Confirm Direct Payment Sent
                        </button>
                      )}

                      {['pending', 'accepted', 'in_progress'].includes(order.status) && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order)}
                          className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-rose-300"
                        >
                          Cancel Order
                        </button>
                      )}

                      {!['completed', 'rejected', 'cancelled', 'disputed'].includes(order.status) && (
                        <button
                          type="button"
                          onClick={() => setDisputeOrderId(order.orderId)}
                          className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-xs text-rose-300"
                        >
                          Open Dispute
                        </button>
                      )}
                    </div>

                    {revisionOrderId === order.orderId && (
                      <div className="p-3 rounded-xl bg-[#060913] border border-white/15 space-y-2">
                        <textarea
                          rows={2}
                          value={revisionNote}
                          onChange={(e) => setRevisionNote(e.target.value)}
                          placeholder="Specify exact edits needed..."
                          className="w-full px-3 py-2 rounded-lg bg-[#0D1322] border border-white/15 text-xs text-white"
                        />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => handleSubmitRevision(order)} className="px-3 py-1.5 rounded-lg bg-amber-600 text-xs font-semibold text-white">
                            Send Revision Request
                          </button>
                          <button type="button" onClick={() => setRevisionOrderId(null)} className="px-3 py-1.5 text-xs text-slate-400">
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {reviewOrderId === order.orderId && (
                      <div className="p-3 rounded-xl bg-[#060913] border border-violet-500/30 space-y-2">
                        <div className="flex items-center gap-3 text-xs text-slate-200">
                          <label>Rating:</label>
                          <select
                            value={reviewRating}
                            onChange={(e) => setReviewRating(Number(e.target.value))}
                            className="px-2 py-1 rounded bg-[#0D1322] border border-white/15 text-white"
                          >
                            {[5, 4, 3, 2, 1].map((n) => (
                              <option key={n} value={n}>{n} Stars</option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share honest feedback on quality and communication..."
                          className="w-full px-3 py-2 rounded-lg bg-[#0D1322] border border-white/15 text-xs text-white"
                        />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => handleSubmitReview(order)} className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-semibold text-white">
                            Publish Verified Review
                          </button>
                          <button type="button" onClick={() => setReviewOrderId(null)} className="px-3 py-1.5 text-xs text-slate-400">
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {disputeOrderId === order.orderId && (
                      <div className="p-3 rounded-xl bg-[#060913] border border-rose-500/30 space-y-2">
                        <textarea
                          rows={2}
                          value={disputeReason}
                          onChange={(e) => setDisputeReason(e.target.value)}
                          placeholder="Describe the issue for administrator dispute review..."
                          className="w-full px-3 py-2 rounded-lg bg-[#0D1322] border border-white/15 text-xs text-white"
                        />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => handleOpenDispute(order)} className="px-3 py-1.5 rounded-lg bg-rose-600 text-xs font-semibold text-white">
                            Submit Dispute
                          </button>
                          <button type="button" onClick={() => setDisputeOrderId(null)} className="px-3 py-1.5 text-xs text-slate-400">
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {expandedOrderId === order.orderId && <OrderChatPanel order={order} />}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === 'wishlist' && (
        <section className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Saved Wishlist ({wishlistServices.length})</h2>
            {wishlistServices.length === 0 ? (
              <p className="text-sm text-slate-400">No services saved in your wishlist yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {wishlistServices.map((svc) => (
                  <ServiceCard key={svc.serviceId} service={svc} seller={sellersById[svc.sellerId]} />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 pt-4 border-t border-white/10">
            <h2 className="text-lg font-bold text-white">Recently Viewed ({recentServices.length})</h2>
            {recentServices.length === 0 ? (
              <p className="text-sm text-slate-400">Services you inspect will appear here.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {recentServices.map((svc) => (
                  <ServiceCard key={svc.serviceId} service={svc} seller={sellersById[svc.sellerId]} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === 'requests' && (
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateCustomRequest} className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Post a Custom Service Request</h2>
            <input
              type="text"
              required
              value={reqTitle}
              onChange={(e) => setReqTitle(e.target.value)}
              placeholder="e.g. Need 60fps Free Fire Montage + Thumbnail"
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <select
              value={reqCategoryId}
              onChange={(e) => setReqCategoryId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            >
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>{c.name}</option>
              ))}
            </select>
            <textarea
              rows={3}
              required
              value={reqDesc}
              onChange={(e) => setReqDesc(e.target.value)}
              placeholder="Describe footage length, style, and goals..."
              className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                value={reqBudget}
                onChange={(e) => setReqBudget(e.target.value)}
                placeholder="Budget (INR)"
                className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
              <input
                type="number"
                min={1}
                value={reqDays}
                onChange={(e) => setReqDays(e.target.value)}
                placeholder="Delivery days"
                className="px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white">
              Publish Custom Request
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-white">Your Custom Requests ({customRequests.length})</h2>
            {customRequests.length === 0 ? (
              <p className="text-sm text-slate-400">No custom requests posted yet.</p>
            ) : (
              customRequests.map((req) => (
                <div key={req.requestId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 space-y-1">
                  <div className="flex justify-between text-xs text-cyan-300">
                    <span>{req.status.toUpperCase()}</span>
                    <span className="font-mono tabular-nums">{formatPrice(req.budget, req.currency)} · {req.deliveryDays}d</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{req.title}</h3>
                  <p className="text-xs text-slate-300">{req.description}</p>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {tab === 'messages' && (
        <section className="grid md:grid-cols-12 gap-4">
          <div className="md:col-span-4 rounded-2xl border border-white/10 bg-[#0D1322] p-4 space-y-2">
            <h2 className="text-sm font-bold text-white">Conversations</h2>
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-400">Visit a creator profile and click Message Creator to start a chat.</p>
            ) : (
              conversations.map((conv) => {
                const otherId = conv.participantIds.find((id) => id !== firebaseUser?.uid) || '';
                return (
                  <button
                    key={conv.conversationId}
                    type="button"
                    onClick={() => openConversation(conv)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                      activeConv?.conversationId === conv.conversationId
                        ? 'border-cyan-400 bg-cyan-500/10 text-white'
                        : 'border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <div className="font-semibold">{conv.participantNames?.[otherId] || otherId}</div>
                    <div className="text-slate-400 truncate mt-0.5">{conv.lastMessage || 'No messages yet'}</div>
                  </button>
                );
              })
            )}
          </div>

          <div className="md:col-span-8 rounded-2xl border border-white/10 bg-[#0D1322] p-4 flex flex-col min-h-[300px]">
            {!activeConv ? (
              <div className="m-auto text-xs text-slate-400">Select a conversation to view messages.</div>
            ) : (
              <>
                <div className="flex-1 space-y-2 overflow-y-auto max-h-72 mb-3">
                  {convMessages.map((m) => (
                    <div key={m.messageId} className={`text-xs p-2.5 rounded-xl max-w-[80%] ${m.senderId === firebaseUser?.uid ? 'ml-auto bg-violet-600/30 text-white' : 'bg-[#060913] text-slate-200'}`}>
                      <div className="text-[11px] text-slate-400">{m.senderName}</div>
                      <div>{m.text}</div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendDm} className="flex gap-2 pt-2 border-t border-white/10">
                  <input
                    type="text"
                    value={dmText}
                    onChange={(e) => setDmText(e.target.value)}
                    placeholder="Type message..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
                  />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-violet-600 text-xs font-semibold text-white">
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      )}

      {tab === 'notifications' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Notifications</h2>
            <button type="button" onClick={refreshNotifications} className="text-xs text-cyan-300 hover:underline">
              Refresh
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-400">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.notificationId}
                className={`rounded-xl border p-4 flex items-start justify-between gap-3 ${
                  n.read ? 'border-white/10 bg-[#0D1322]/60' : 'border-cyan-400/30 bg-[#0D1322]'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-white">{n.title}</div>
                  <p className="text-xs text-slate-300">{n.body}</p>
                </div>
                {!n.read && n.userId === firebaseUser?.uid && (
                  <button
                    type="button"
                    onClick={async () => {
                      await markNotificationRead(n.notificationId);
                      await refreshNotifications();
                    }}
                    className="text-xs text-cyan-300 hover:underline shrink-0"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {tab === 'settings' && (
        <section className="grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-4">
            <h2 className="text-base font-bold text-white">Profile & Preferences</h2>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Private Phone (only visible to you & admins)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-sm text-white"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span>Language</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => setLanguage('en')} className={`px-3 py-1 rounded ${language === 'en' ? 'bg-violet-600 text-white' : 'bg-[#060913]'}`}>English</button>
                <button type="button" onClick={() => setLanguage('bn')} className={`px-3 py-1 rounded ${language === 'bn' ? 'bg-violet-600 text-white' : 'bg-[#060913]'}`}>বাংলা</button>
              </div>
            </div>
            <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
              <span>Reduced Motion Accessibility</span>
              <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
            </label>
            <button
              type="button"
              onClick={async () => {
                if (!firebaseUser) return;
                await updateUserProfileFields(firebaseUser.uid, { displayName });
                await updateUserPrivateSettings(firebaseUser.uid, { phone });
                showToast('success', 'Account settings saved.');
              }}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
            >
              Save Changes
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-5 space-y-4">
            <h2 className="text-base font-bold text-white">Security & Referral Link</h2>
            <div className="text-xs text-slate-300 space-y-1">
              <div>Email: {firebaseUser?.email}</div>
              <div>
                Verification Status:{' '}
                <span className={firebaseUser?.emailVerified ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                  {firebaseUser?.emailVerified ? 'Verified' : 'Not Verified'}
                </span>
              </div>
            </div>
            {!firebaseUser?.emailVerified && (
              <button
                type="button"
                onClick={resendVerificationEmail}
                className="px-3 py-2 rounded-lg bg-amber-600 text-xs font-semibold text-white"
              >
                Resend Verification Email
              </button>
            )}
            {firebaseUser?.email && (
              <button
                type="button"
                onClick={() => sendPasswordReset(firebaseUser.email!)}
                className="px-3 py-2 rounded-lg border border-white/15 text-xs text-slate-200"
              >
                Send Password Reset Email
              </button>
            )}

            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="text-xs font-semibold text-white">Invite Friends (Referral Link)</div>
              <p className="text-xs text-slate-400">
                Share your referral link. Rewards are disabled in Phase 1 until explicitly configured.
              </p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={`${window.location.origin}/?ref=${firebaseUser?.uid || ''}`}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs font-mono text-slate-300"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(`${window.location.origin}/?ref=${firebaseUser?.uid || ''}`);
                    showToast('success', 'Referral link copied.');
                  }}
                  className="px-3 py-2 rounded-lg bg-cyan-600 text-xs font-semibold text-white"
                >
                  Copy
                </button>
              </div>
              <div className="text-xs text-slate-400 tabular-nums">
                Recorded referrals: {referrals.length}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
