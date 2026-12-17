import React from 'react';
import { Compass, HelpCircle, LayoutDashboard, ShieldCheck, Users } from 'lucide-react';
import { RouteView, useApp } from '../contexts/AppContext';

export const Navbar: React.FC = () => {
  const { route, navigate, firebaseUser, userPublic, setAuthModalOpen, setAuthMode, t } = useApp();

  const navItems: { view: RouteView; label: string }[] = [
    { view: 'explore', label: t.navExplore },
    { view: 'creators', label: t.navCreators },
    { view: 'dashboard', label: t.navDashboard },
    { view: 'support', label: t.navSupport },
    { view: 'legal', label: t.navLegal },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060913]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('home');
            }}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
          >
            FRAGZIVO
          </a>

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active = route === item.view;
              return (
                <a
                  key={item.view}
                  href={`/${item.view}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.view);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-cyan-300 border-cyan-400'
                      : 'text-slate-300 border-transparent hover:text-white hover:border-white/30'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="shrink-0">
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {userPublic?.displayName ? userPublic.displayName.split(' ')[0] : t.navDashboard}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setAuthModalOpen(true);
                }}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#060913]/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-5 h-14">
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              route === 'home' ? 'text-cyan-300' : 'text-slate-400'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              route === 'explore' ? 'text-cyan-300' : 'text-slate-400'
            }`}
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>{t.navExplore}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('creators')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              route === 'creators' ? 'text-cyan-300' : 'text-slate-400'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>{t.navCreators}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              route === 'dashboard' ? 'text-cyan-300' : 'text-slate-400'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
            <span>Panel</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('support')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              route === 'support' ? 'text-cyan-300' : 'text-slate-400'
            }`}
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>{t.navSupport}</span>
          </button>
        </div>
      </nav>
    </>
  );
};
