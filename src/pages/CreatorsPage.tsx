import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const CreatorsPage: React.FC = () => {
  const { sellersById, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const sellers = useMemo(() => {
    const list = Object.values(sellersById);
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      if (verifiedOnly && s.verificationStatus !== 'approved') return false;
      if (!q) return true;
      const hay = `${s.displayName} ${s.headline || ''} ${(s.skills || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sellersById, search, verifiedOnly]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Independent Gaming Creators</h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse real creator profiles, skills, availability, and verified portfolios.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search creators by name or skill..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D1322] border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-[#0D1322] text-xs font-medium text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
          />
          <span>Verified Creators Only</span>
        </label>
      </div>

      {sellers.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-10 text-center space-y-2">
          <h2 className="text-base font-bold text-white">No creator profiles found</h2>
          <p className="text-sm text-slate-400">
            Creators who set up their studio profile will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {sellers.map((seller) => (
            <article
              key={seller.sellerId}
              className="rounded-xl border border-white/10 bg-[#0D1322] p-5 flex flex-col gap-3 hover:border-cyan-400/40 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#121A2F] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center text-sm font-bold text-cyan-300">
                  {seller.avatarUrl ? (
                    <img
                      src={seller.avatarUrl}
                      alt={seller.displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    seller.displayName.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-base font-bold text-white truncate">{seller.displayName}</h2>
                    {seller.verificationStatus === 'approved' && (
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" aria-label="Verified Creator" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    {seller.availability === 'available'
                      ? 'Available for orders'
                      : seller.availability === 'busy'
                        ? 'Currently busy'
                        : 'On vacation'}
                  </p>
                </div>
              </div>

              {seller.headline && <p className="text-sm text-slate-200 line-clamp-2">{seller.headline}</p>}

              <div className="text-xs text-slate-400 flex items-center gap-2 tabular-nums">
                <span>{seller.completedOrdersCount} completed orders</span>
                <span aria-hidden="true">·</span>
                <span>{seller.reviewCount > 0 ? `${seller.ratingAvg.toFixed(1)} rating` : 'No reviews yet'}</span>
              </div>

              {seller.skills && seller.skills.length > 0 && (
                <p className="text-xs text-slate-400 truncate">{seller.skills.join(' · ')}</p>
              )}

              <button
                type="button"
                onClick={() => navigate('creator_detail', seller.sellerId)}
                className="mt-auto px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
              >
                View Creator Profile
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};
