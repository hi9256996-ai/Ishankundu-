import React, { useState } from 'react';
import { Bookmark, CheckCircle2, GitCompare, Star } from 'lucide-react';
import { SellerProfile, ServiceListing } from '../types/marketplace';
import { formatPrice } from '../utils/marketplace';
import { useApp } from '../contexts/AppContext';

interface ServiceCardProps {
  service: ServiceListing;
  seller?: SellerProfile;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({ service, seller }) => {
  const { navigate, userPrivate, toggleWishlist, compareIds, toggleCompare } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const isSaved = userPrivate?.wishlistIds?.includes(service.serviceId) ?? false;
  const isCompared = compareIds.includes(service.serviceId);
  const isVerified = service.sellerVerified || seller?.verificationStatus === 'approved';

  return (
    <article className="group flex flex-col rounded-xl border border-white/10 bg-[#0D1322] overflow-hidden hover:border-cyan-400/40 transition-colors">
      <div className="relative aspect-[4/3] bg-[#121A2F] overflow-hidden">
        {service.coverImageUrl && !imgFailed ? (
          <img
            src={service.coverImageUrl}
            alt={service.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#141D35] via-[#0D1322] to-[#1A1335] flex flex-col items-center justify-center p-4 text-center">
            <span className="text-xs font-medium text-cyan-300">{service.categoryName}</span>
            <p className="mt-1 text-sm font-semibold text-slate-200 line-clamp-2">{service.title}</p>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="truncate">{service.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums shrink-0">{service.deliveryDays}d delivery</span>
        </div>

        <button
          type="button"
          onClick={() => navigate('service_detail', service.serviceId)}
          className="text-left text-base font-bold text-white hover:text-cyan-300 transition-colors line-clamp-2"
        >
          {service.title}
        </button>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
          <button
            type="button"
            onClick={() => navigate('creator_detail', service.sellerId)}
            className="flex items-center gap-1.5 hover:text-cyan-300 truncate"
          >
            <span className="truncate">{service.sellerName}</span>
            {isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-label="Verified Creator" />}
          </button>

          <div className="flex items-center gap-1 text-amber-300 tabular-nums shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-300" aria-hidden="true" />
            <span>{service.reviewCount > 0 ? service.ratingAvg.toFixed(1) : 'New'}</span>
            {service.reviewCount > 0 && <span className="text-slate-400">({service.reviewCount})</span>}
          </div>
        </div>

        <div className="mt-auto pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <div>
            <span className="text-xs text-slate-400 block">Creator Price</span>
            <span className="font-mono text-base font-bold text-white tabular-nums">
              {formatPrice(service.price, service.currency)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleCompare(service.serviceId)}
              aria-label={`Compare ${service.title}`}
              className={`p-2 rounded-lg border text-xs transition-colors ${
                isCompared
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <GitCompare className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(service.serviceId)}
              aria-label={`${isSaved ? 'Remove from wishlist' : 'Save to wishlist'}: ${service.title}`}
              className={`p-2 rounded-lg border text-xs transition-colors ${
                isSaved
                  ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                  : 'border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-violet-300' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => navigate('service_detail', service.serviceId)}
              className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
            >
              View
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
