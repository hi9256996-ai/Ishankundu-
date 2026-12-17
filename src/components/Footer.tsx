import React from 'react';
import { useApp } from '../contexts/AppContext';

export const Footer: React.FC = () => {
  const { navigate, language, setLanguage } = useApp();

  return (
    <footer className="border-t border-white/10 bg-[#060913] pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="font-display text-lg font-extrabold text-white">FRAGZIVO</div>
          <p className="text-xs text-slate-400 max-w-md">
            Create. Connect. Earn. Grow. Independent gaming creator service marketplace — free to join with 0% platform commission in Phase 1.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
          <button type="button" onClick={() => navigate('explore')} className="hover:text-white">
            Explore Services
          </button>
          <button type="button" onClick={() => navigate('creators')} className="hover:text-white">
            Creators
          </button>
          <button type="button" onClick={() => navigate('support')} className="hover:text-white">
            Support & Appeals
          </button>
          <button type="button" onClick={() => navigate('legal')} className="hover:text-white">
            Draft Policies & Terms
          </button>
          <div className="inline-flex items-center gap-1 border border-white/15 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-1 rounded ${language === 'en' ? 'bg-violet-600 text-white' : 'text-slate-400'}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              className={`px-2 py-1 rounded ${language === 'bn' ? 'bg-violet-600 text-white' : 'text-slate-400'}`}
            >
              বাংলা
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
