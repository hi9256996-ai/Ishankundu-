import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatPrice } from '../utils/marketplace';

export const CompareDrawer: React.FC = () => {
  const { compareIds, toggleCompare, services, sellersById, navigate } = useApp();
  const [expanded, setExpanded] = useState(false);

  const selected = services.filter((s) => compareIds.includes(s.serviceId));
  if (selected.length === 0) return null;

  return (
    <div className="fixed bottom-16 md:bottom-4 right-4 z-30 max-w-3xl w-[calc(100%-2rem)]">
      {expanded ? (
        <div className="rounded-2xl border border-cyan-400/30 bg-[#0D1322]/95 backdrop-blur-md p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Service Comparison ({selected.length}/3)</h3>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Collapse service comparison"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-4">Metric</th>
                  {selected.map((svc) => (
                    <th key={svc.serviceId} className="py-2 px-3 text-white font-semibold min-w-[160px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{svc.title}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${svc.title} from comparison`}
                          onClick={() => toggleCompare(svc.serviceId)}
                          className="text-slate-400 hover:text-rose-400"
                        >
                          ×
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-300">
                <tr>
                  <td className="py-2 pr-4 text-slate-400">Creator</td>
                  {selected.map((svc) => (
                    <td key={svc.serviceId} className="py-2 px-3">
                      {svc.sellerName} ({sellersById[svc.sellerId]?.availability || 'available'})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-4 text-slate-400">Price</td>
                  {selected.map((svc) => (
                    <td key={svc.serviceId} className="py-2 px-3 font-mono tabular-nums text-white font-semibold">
                      {formatPrice(svc.price, svc.currency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-4 text-slate-400">Delivery</td>
                  {selected.map((svc) => (
                    <td key={svc.serviceId} className="py-2 px-3 tabular-nums">
                      {svc.deliveryDays} days
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-4 text-slate-400">Revisions</td>
                  {selected.map((svc) => (
                    <td key={svc.serviceId} className="py-2 px-3 tabular-nums">
                      {svc.revisionsLimit}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-4 text-slate-400">Action</td>
                  {selected.map((svc) => (
                    <td key={svc.serviceId} className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => {
                          setExpanded(false);
                          navigate('service_detail', svc.serviceId);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium"
                      >
                        Open Service
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-cyan-400/30 bg-[#0D1322]/95 px-4 py-2.5">
          <span className="text-xs font-medium text-slate-200 tabular-nums">
            {selected.length} service{selected.length > 1 ? 's' : ''} selected for comparison
          </span>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            Compare Now
          </button>
        </div>
      )}
    </div>
  );
};
