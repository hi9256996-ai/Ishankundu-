import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Flag, MessageSquare, Share2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PortfolioItem, Review, SellerProfile } from '../types/marketplace';
import {
  fetchPortfolios,
  fetchSellerProfile,
  fetchVisibleReviews,
  startOrGetConversation,
  submitAbuseReport,
} from '../services/firestoreService';
import { ServiceCard } from '../components/ServiceCard';

export const CreatorDetailPage: React.FC = () => {
  const {
    selectedCreatorId,
    services,
    sellersById,
    navigate,
    firebaseUser,
    userPublic,
    setAuthModalOpen,
    setDashboardPersona,
    showToast,
  } = useApp();

  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!selectedCreatorId) return;
      setLoading(true);
      try {
        const cached = sellersById[selectedCreatorId] || (await fetchSellerProfile(selectedCreatorId));
        const [pf, revs] = await Promise.all([
          fetchPortfolios(selectedCreatorId),
          fetchVisibleReviews({ sellerId: selectedCreatorId }),
        ]);
        if (!active) return;
        setSeller(cached);
        setPortfolios(pf);
        setReviews(revs);
        if (cached) document.title = `${cached.displayName} · Creator Profile | FRAGZIVO`;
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
  }, [selectedCreatorId, sellersById]);

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-56 rounded-2xl bg-[#0D1322] border border-white/10 animate-pulse" />
      </main>
    );
  }

  if (!seller) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Creator Profile Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('creators')}
          className="px-5 py-2.5 rounded-xl bg-violet-600 text-sm font-semibold text-white"
        >
          Browse Creators
        </button>
      </main>
    );
  }

  const creatorServices = services.filter((s) => s.sellerId === seller.sellerId);

  const handleMessageCreator = async () => {
    if (!firebaseUser || !userPublic) {
      setAuthModalOpen(true);
      return;
    }
    if (!firebaseUser.emailVerified) {
      showToast('error', 'Verify your email address before messaging creators.');
      return;
    }
    if (firebaseUser.uid === seller.sellerId) return;
    await startOrGetConversation(
      { uid: firebaseUser.uid, name: userPublic.displayName },
      { uid: seller.sellerId, name: seller.displayName },
    );
    setDashboardPersona('customer');
    navigate('dashboard');
    showToast('success', 'Conversation started in your Messages tab.');
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      <button
        type="button"
        onClick={() => navigate('creators')}
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Creators</span>
      </button>

      {/* Creator Header Banner */}
      <section className="rounded-2xl border border-white/10 bg-[#0D1322] overflow-hidden">
        <div className="h-40 sm:h-52 bg-gradient-to-r from-[#141D35] via-[#1B133A] to-[#0D2235] relative">
          {seller.coverUrl && (
            <img
              src={seller.coverUrl}
              alt={`${seller.displayName} cover`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}
        </div>
        <div className="p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl border-2 border-[#060913] bg-[#121A2F] overflow-hidden shrink-0 flex items-center justify-center text-lg font-bold text-cyan-300">
              {seller.avatarUrl ? (
                <img src={seller.avatarUrl} alt={seller.displayName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                seller.displayName.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-white">{seller.displayName}</h1>
                {seller.verificationStatus === 'approved' && (
                  <CheckCircle2 className="w-5 h-5 text-cyan-400" aria-label="Verified Creator" />
                )}
              </div>
              {seller.headline && <p className="text-sm text-slate-300">{seller.headline}</p>}
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 tabular-nums">
                <span>Status: {seller.availability}</span>
                <span aria-hidden="true">·</span>
                <span>{seller.completedOrdersCount} completed orders</span>
                <span aria-hidden="true">·</span>
                <span>{seller.reviewCount > 0 ? `${seller.ratingAvg.toFixed(1)} ★ (${seller.reviewCount})` : 'No reviews yet'}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {firebaseUser?.uid !== seller.sellerId && (
              <button
                type="button"
                onClick={handleMessageCreator}
                className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message Creator</span>
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(`${window.location.origin}/creator/${seller.sellerId}`);
                showToast('success', 'Creator link copied.');
              }}
              className="px-3 py-2 rounded-xl border border-white/15 text-xs text-slate-200 inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!firebaseUser) {
                  setAuthModalOpen(true);
                  return;
                }
                await submitAbuseReport(firebaseUser.uid, 'user', seller.sellerId, 'Reported creator profile for review');
                showToast('success', 'Reported to administrators.');
              }}
              className="px-3 py-2 rounded-xl border border-white/15 text-xs text-slate-400 hover:text-rose-300 inline-flex items-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report</span>
            </button>
          </div>
        </div>

        {(seller.bio || (seller.skills && seller.skills.length > 0)) && (
          <div className="px-6 pb-6 pt-2 border-t border-white/10 space-y-2">
            {seller.bio && <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{seller.bio}</p>}
            {seller.skills && seller.skills.length > 0 && (
              <p className="text-xs text-cyan-300">Skills: {seller.skills.join(' · ')}</p>
            )}
          </div>
        )}
      </section>

      {/* Services */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Published Services ({creatorServices.length})</h2>
        {creatorServices.length === 0 ? (
          <p className="text-sm text-slate-400">This creator has not published active services yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {creatorServices.map((svc) => (
              <ServiceCard key={svc.serviceId} service={svc} seller={seller} />
            ))}
          </div>
        )}
      </section>

      {/* Portfolio */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Uploaded Portfolio ({portfolios.length})</h2>
        {portfolios.length === 0 ? (
          <p className="text-sm text-slate-400">No portfolio projects uploaded yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {portfolios.map((pf) => (
              <div key={pf.portfolioId} className="rounded-xl border border-white/10 bg-[#0D1322] overflow-hidden">
                {pf.mediaType === 'video' ? (
                  <video src={pf.mediaUrl} controls className="w-full aspect-video bg-black" />
                ) : (
                  <img src={pf.mediaUrl} alt={pf.title} referrerPolicy="no-referrer" className="w-full aspect-[4/3] object-cover" />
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

      {/* Reviews */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Verified Order Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-400">No verified reviews yet.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div key={rev.reviewId} className="rounded-xl border border-white/10 bg-[#0D1322] p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{rev.customerName}</span>
                  <span className="text-amber-300 font-mono">{rev.rating}/5 ★</span>
                </div>
                <p className="text-sm text-slate-300">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
