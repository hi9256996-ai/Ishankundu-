import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { filterAndSortServices } from '../utils/marketplace';
import { ServiceCard } from '../components/ServiceCard';

export const ExplorePage: React.FC<{ initialCategory?: string }> = ({ initialCategory }) => {
  const { t, categories, services, sellersById, language, refreshMarketplace } = useApp();

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState(initialCategory || 'all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDeliveryDays, setMaxDeliveryDays] = useState('');
  const [minRating, setMinRating] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'rating' | 'price_asc' | 'price_desc'>('newest');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (initialCategory) setCategoryId(initialCategory);
  }, [initialCategory]);

  const filtered = useMemo(() => {
    return filterAndSortServices(services, sellersById, {
      query,
      categoryId,
      minPrice: minPrice ? Number(minPrice) : null,
      maxPrice: maxPrice ? Number(maxPrice) : null,
      maxDeliveryDays: maxDeliveryDays ? Number(maxDeliveryDays) : null,
      minRating: minRating ? Number(minRating) : null,
      verifiedOnly,
      availableOnly,
      sortBy,
    });
  }, [
    services,
    sellersById,
    query,
    categoryId,
    minPrice,
    maxPrice,
    maxDeliveryDays,
    minRating,
    verifiedOnly,
    availableOnly,
    sortBy,
  ]);

  const resetFilters = () => {
    setQuery('');
    setCategoryId('all');
    setMinPrice('');
    setMaxPrice('');
    setMaxDeliveryDays('');
    setMinRating('');
    setVerifiedOnly(false);
    setAvailableOnly(false);
    setSortBy('newest');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Explore Gaming Creator Services</h1>
          <p className="text-sm text-slate-400 mt-1">
            Filter by category, creator price, delivery time, rating, and availability.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refreshMarketplace()}
          className="px-4 py-2 rounded-lg border border-white/15 bg-[#0D1322] hover:border-cyan-400/40 text-xs font-semibold text-slate-200 self-start md:self-auto"
        >
          Refresh Listings
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search services"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
          >
            <option value="all">{t.allCategories}</option>
            {categories
              .filter((c) => c.active)
              .map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>
                  {language === 'bn' && cat.nameBn ? cat.nameBn : cat.name}
                </option>
              ))}
          </select>

          <select
            aria-label="Sort services"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3.5 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
          >
            <option value="newest">Sort: Newest</option>
            <option value="popular">Sort: Popular</option>
            <option value="rating">Sort: Highest Rating</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2.5 rounded-xl border border-white/15 bg-[#060913] hover:border-cyan-400/40 text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-2 shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>
        </div>

        {showFilters && (
          <div className="pt-3 border-t border-white/10 grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Min Budget</label>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Max Budget</label>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Any"
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Max Delivery (days)</label>
              <input
                type="number"
                min={1}
                value={maxDeliveryDays}
                onChange={(e) => setMaxDeliveryDays(e.target.value)}
                placeholder="e.g. 3"
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Minimum Rating</label>
              <select
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060913] border border-white/15 text-xs text-white"
              >
                <option value="">Any rating</option>
                <option value="4">4.0+ stars</option>
                <option value="4.5">4.5+ stars</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer py-2">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="rounded border-white/20 bg-[#060913]"
              />
              <span>{t.verifiedOnly}</span>
            </label>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer py-2">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="rounded border-white/20 bg-[#060913]"
                />
                <span>{t.availableOnly}</span>
              </label>
              <button type="button" onClick={resetFilters} className="text-xs text-cyan-300 hover:underline">
                Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="text-xs text-slate-400 tabular-nums">
        Showing {filtered.length} service{filtered.length === 1 ? '' : 's'}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-white">No matching services found</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {services.length === 0
              ? 'No creator services are published yet. Creators can sign in to publish the first listing.'
              : 'Try broadening your search keywords, price range, or category filters.'}
          </p>
          {services.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((svc) => (
            <ServiceCard key={svc.serviceId} service={svc} seller={sellersById[svc.sellerId]} />
          ))}
        </div>
      )}
    </main>
  );
};
