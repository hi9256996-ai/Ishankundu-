import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './contexts/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { CompareDrawer } from './components/CompareDrawer';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { CreatorsPage } from './pages/CreatorsPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { CreatorDetailPage } from './pages/CreatorDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { LegalPage, SupportPage } from './pages/SupportAndLegalPages';

const AppContent: React.FC = () => {
  const { route, platformSettings, toast, clearToast } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    if (route === 'home') {
      document.title = 'FRAGZIVO — Create. Connect. Earn. Grow. | Gaming Creator Marketplace';
    } else if (route === 'explore') {
      document.title = 'Explore Gaming Creator Services | FRAGZIVO';
    } else if (route === 'creators') {
      document.title = 'Independent Gaming Creators | FRAGZIVO';
    } else if (route === 'support') {
      document.title = 'Support Center | FRAGZIVO';
    } else if (route === 'legal') {
      document.title = 'Legal & Transparency Policies | FRAGZIVO';
    } else if (route === 'dashboard') {
      document.title = 'Workspace Dashboard | FRAGZIVO';
    }
  }, [route]);

  useEffect(() => {
    const token = platformSettings.searchConsoleToken?.trim();
    const existingMeta = document.querySelector('meta[name="google-site-verification"]');
    if (token) {
      if (existingMeta) {
        existingMeta.setAttribute('content', token);
      } else {
        const meta = document.createElement('meta');
        meta.name = 'google-site-verification';
        meta.content = token;
        document.head.appendChild(meta);
      }
    }

    const prodDomain = platformSettings.productionDomain?.trim().replace(/\/+$/, '');
    const existingCanonical = document.querySelector('link[rel="canonical"]');
    if (prodDomain) {
      const canonicalHref = `${prodDomain}${window.location.pathname}`;
      if (existingCanonical) {
        existingCanonical.setAttribute('href', canonicalHref);
      } else {
        const link = document.createElement('link');
        link.rel = 'canonical';
        link.href = canonicalHref;
        document.head.appendChild(link);
      }
    }
  }, [platformSettings.productionDomain, platformSettings.searchConsoleToken, route]);

  return (
    <div className="min-h-screen flex flex-col bg-[#060913] text-slate-100">
      <Navbar />

      <div className="flex-1">
        {route === 'home' && <HomePage onSelectCategory={(cat) => setSelectedCategory(cat)} />}
        {route === 'explore' && <ExplorePage initialCategory={selectedCategory} />}
        {route === 'creators' && <CreatorsPage />}
        {route === 'service_detail' && <ServiceDetailPage />}
        {route === 'creator_detail' && <CreatorDetailPage />}
        {route === 'dashboard' && <DashboardPage />}
        {route === 'support' && <SupportPage />}
        {route === 'legal' && <LegalPage />}
      </div>

      <Footer />
      <CompareDrawer />
      <AuthModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-20 right-4 z-50 max-w-sm rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 shadow-lg ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
              : toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
                : 'bg-[#0D1322]/95 border-cyan-400/40 text-cyan-100'
          }`}
        >
          <span>{toast.message}</span>
          <button type="button" onClick={clearToast} aria-label="Dismiss notification" className="opacity-75 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
