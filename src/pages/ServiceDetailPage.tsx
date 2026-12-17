import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, CheckCircle2, Flag, Share2, ShieldAlert, Star } from 'lucide-react';
import { doc, getDoc, increment, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useApp } from '../contexts/AppContext';
import { Order, PortfolioItem, Review, ServiceListing } from '../types/marketplace';
import {
  createOrder,
  fetchOrdersForUser,
  fetchPortfolios,
  fetchVisibleReviews,
  submitAbuseReport,
} from '../services/firestoreService';
import { formatPrice, hasDuplicateActiveOrder, validateOrderInput } from '../utils/marketplace';

export const ServiceDetailPage: React.FC = () => {
  const {
    selectedServiceId,
    services,
    sellersById,
    navigate,
    firebaseUser,
    userPublic,
    userPrivate,
    toggleWishlist,
    recordRecentlyViewed,
    setAuthModalOpen,
    showToast,
  } = useApp();

  const [service, setService] = useState<ServiceListing | null>(null);
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [agreedScope, setAgreedScope] = useState('');
  const [requirements, setRequirements] = useState('');
  const [paymentAck, setPaymentAck] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!selectedServiceId) return;
      setLoading(true);
      try {
        const cached = services.find((s) => s.serviceId === selectedServiceId) || null;
        let current = cached;
        if (!current) {
          const snap = await getDoc(doc(db, 'services', selectedServiceId));
          if (snap.exists()) current = snap.data() as ServiceListing;
        }
        if (!active) return;
        setService(current);

        if (current) {
          document.title = `${current.title} | FRAGZIVO`;
          setAgreedScope(`Standard delivery: ${current.title} (${current.deliveryDays} days, ${current.revisionsLimit} revisions)`);
          const [pf, revs] = await Promise.all([
            fetchPortfolios(current.sellerId),
            fetchVisibleReviews({ serviceId: current.serviceId }),
          ]);
          if (!active) return;
          setPortfolios(pf.filter((p) => !p.serviceId || p.serviceId === current!.serviceId));
          setReviews(revs);
          recordRecentlyViewed(current.serviceId);
          if (firebaseUser && firebaseUser.uid !== current.sellerId) {
            updateDoc(doc(db, 'services', current.serviceId), {
              viewsCount: increment(1),
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [selectedServiceId, services, firebaseUser, recordRecentlyViewed]);

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-64 rounded-2xl bg-[#0D1322] border border-white/10 animate-pulse" />
      </main>
    );
  }

  if (!service) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Service Not Found</h1>
        <p className="text-sm text-slate-400">This service listing may have been paused or removed.</p>
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="px-5 py-2.5 rounded-xl bg-violet-600 text-sm font-semibold text-white"
        >
          Back to Explore
        </button>
      </main>
    );
  }

  const seller = sellersById[service.sellerId];
  const isSaved = userPrivate?.wishlistIds?.includes(service.serviceId) ?? false;
  const isVerified = service.sellerVerified || seller?.verificationStatus === 'approved';

  const handleCopyShareLink = async () => {
    const base = `${window.location.origin}/service/${service.serviceId}`;
    const url = firebaseUser ? `${base}?ref=${firebaseUser.uid}` : base;
    await navigator.clipboard.writeText(url);
    showToast('success', 'Shareable service link copied.');
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userPublic) {
      setAuthModalOpen(true);
      return;
    }
    if (!firebaseUser.emailVerified) {
      showToast('error', 'Please verify your email address before placing an order.');
      return;
    }
    if (!paymentAck) {
      showToast('error', 'Please confirm you understand direct seller-customer payment terms.');
      return;
    }

    const validationError = validateOrderInput({
      customerId: firebaseUser.uid,
      sellerId: service.sellerId,
      agreedScope,
      requirements,
      agreedPrice: service.price,
    });
    if (validationError) {
      showToast('error', validationError);
      return;
    }

    setSubmittingOrder(true);
    try {
      const existing: Order[] = await fetchOrdersForUser(firebaseUser.uid, 'customer');
      if (hasDuplicateActiveOrder(existing, firebaseUser.uid, service.serviceId)) {
        showToast('error', 'You already have an active order in progress for this service.');
        setSubmittingOrder(false);
        return;
      }

      await createOrder({
        customerId: firebaseUser.uid,
        customerName: userPublic.displayName,
        service,
        agreedScope,
        requirements,
      });
      setOrderModalOpen(false);
      showToast('success', 'Order request sent! Track progress in your Customer Workspace.');
      navigate('dashboard');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not create order.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    if (reportReason.trim().length < 4) {
      showToast('error', 'Provide a brief reason for reporting.');
      return;
    }
    await submitAbuseReport(firebaseUser.uid, 'service', service.serviceId, reportReason);
    setReportOpen(false);
    setReportReason('');
    showToast('success', 'Report submitted to FRAGZIVO moderation.');
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      <button
        type="button"
        onClick={() => navigate('explore')}
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Services</span>
      </button>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Details */}
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{service.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{service.viewsCount} views</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{service.ordersCount} orders</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{service.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
              <button
                type="button"
                onClick={() => navigate('creator_detail', service.sellerId)}
                className="inline-flex items-center gap-1.5 font-semibold text-cyan-300 hover:underline"
              >
                <span>{service.sellerName}</span>
                {isVerified && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
              </button>
              <div className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
                <Star className="w-4 h-4 fill-amber-300" />
                <span>{service.reviewCount > 0 ? `${service.ratingAvg.toFixed(1)} (${service.reviewCount})` : 'No reviews yet'}</span>
              </div>
            </div>
          </div>

          {service.coverImageUrl && (
            <div className="aspect-[16/9] rounded-2xl border border-white/10 overflow-hidden bg-[#0D1322]">
              <img
                src={service.coverImageUrl}
                alt={service.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <section className="rounded-2xl border border-white/10 bg-[#0D1322] p-6 space-y-3">
            <h2 className="text-lg font-bold text-white">Service Description</h2>
            <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{service.description}</p>
            {service.packagesSummary && (
              <div className="pt-3 border-t border-white/10 space-y-1">
                <h3 className="text-sm font-semibold text-white">Package Scope</h3>
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{service.packagesSummary}</p>
              </div>
            )}
            {service.requirementsPrompt && (
              <div className="pt-3 border-t border-white/10 space-y-1">
                <h3 className="text-sm font-semibold text-white">What the Creator Needs From You</h3>
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{service.requirementsPrompt}</p>
              </div>
            )}
          </section>

          {/* Actual Uploaded Seller Portfolio */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">Creator Portfolio Samples</h2>
            {portfolios.length === 0 ? (
              <p className="text-sm text-slate-400">No portfolio media uploaded for this service yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {portfolios.map((pf) => (
                  <div key={pf.portfolioId} className="rounded-xl border border-white/10 bg-[#0D1322] overflow-hidden">
                    {pf.mediaType === 'video' ? (
                      <video src={pf.mediaUrl} controls className="w-full aspect-video bg-black" />
                    ) : (
                      <img
                        src={pf.mediaUrl}
                        alt={pf.title}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[4/3] object-cover"
                      />
                    )}
                    <div className="p-3 space-y-1">
                      <div className="text-sm font-semibold text-white">{pf.title}</div>
                      {pf.description && <p className="text-xs text-slate-400">{pf.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Verified-Order Reviews */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">Verified Order Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-400">No verified order reviews yet.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.reviewId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">{rev.customerName}</span>
                      <span className="text-amber-300 font-mono tabular-nums">{rev.rating}/5 ★</span>
                    </div>
                    <p className="text-sm text-slate-300">{rev.comment}</p>
                    {rev.sellerReply && (
                      <div className="mt-2 pt-2 border-t border-white/10 text-xs text-cyan-200">
                        <span className="font-semibold">Creator reply: </span>
                        {rev.sellerReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Order Box */}
        <aside className="lg:col-span-4 rounded-2xl border border-white/15 bg-[#0D1322] p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-400">Creator-Defined Price</span>
            <span className="font-mono text-2xl font-extrabold text-white tabular-nums">
              {formatPrice(service.price, service.currency)}
            </span>
          </div>

          <div className="space-y-2 text-xs text-slate-300 border-y border-white/10 py-3">
            <div className="flex justify-between">
              <span className="text-slate-400">Delivery Time</span>
              <span className="font-semibold tabular-nums">{service.deliveryDays} days</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Revisions Included</span>
              <span className="font-semibold tabular-nums">{service.revisionsLimit}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Platform Fee</span>
              <span className="font-semibold text-cyan-300">Free (0%)</span>
            </div>
          </div>

          <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Direct Payment Model</span>
            </div>
            <p className="text-amber-100/80 leading-relaxed">
              FRAGZIVO does not hold or collect money. You and the creator arrange payment directly after agreeing on scope.
            </p>
          </div>

          <button
            type="button"
            disabled={seller?.availability === 'vacation'}
            onClick={() => {
              if (!firebaseUser) {
                setAuthModalOpen(true);
                return;
              }
              setOrderModalOpen(true);
            }}
            className="w-full py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white transition-colors disabled:opacity-50"
          >
            {seller?.availability === 'vacation' ? 'Creator on Vacation' : 'Request Order'}
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => toggleWishlist(service.serviceId)}
              className="py-2 px-3 rounded-lg border border-white/15 hover:bg-white/5 text-xs text-slate-200 inline-flex items-center justify-center gap-1"
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-violet-400 text-violet-300' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="py-2 px-3 rounded-lg border border-white/15 hover:bg-white/5 text-xs text-slate-200 inline-flex items-center justify-center gap-1"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(!reportOpen)}
              className="py-2 px-3 rounded-lg border border-white/15 hover:border-rose-400/40 text-xs text-slate-300 hover:text-rose-300 inline-flex items-center justify-center gap-1"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report</span>
            </button>
          </div>

          {reportOpen && (
            <form onSubmit={handleSubmitReport} className="space-y-2 pt-2 border-t border-white/10">
              <textarea
                rows={2}
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe fake portfolio, spam, or policy issue..."
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
              >
                Submit Report
              </button>
            </form>
          )}
        </aside>
      </div>

      {/* Order Creation Modal */}
      {orderModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onSubmit={handleCreateOrder}
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0D1322] p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-white">Request Order · {service.title}</h2>
            <p className="text-xs text-slate-400">
              Agreed price locked on this order: <strong className="text-white">{formatPrice(service.price, service.currency)}</strong>
            </p>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Agreed Scope</label>
              <textarea
                rows={2}
                required
                value={agreedScope}
                onChange={(e) => setAgreedScope(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#060913] border border-white/15 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Your Project Requirements & Footage Links</label>
              <textarea
                rows={4}
                required
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Share gameplay links, channel branding notes, resolution, or references..."
                className="w-full px-3 py-2 rounded-xl bg-[#060913] border border-white/15 text-sm text-white"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={paymentAck}
                onChange={(e) => setPaymentAck(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I understand FRAGZIVO does not collect or guarantee payments in Phase 1, and payment is arranged directly with the creator.
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOrderModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingOrder}
                className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white disabled:opacity-50"
              >
                {submittingOrder ? 'Creating Order...' : 'Submit Order Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
