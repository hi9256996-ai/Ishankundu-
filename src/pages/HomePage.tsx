import React, { useState } from 'react';
import { ArrowRight, Globe, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ServiceCard } from '../components/ServiceCard';

const CATEGORY_VISUALS: Record<string, string> = {
  'gaming-video-editing': '/src/assets/images/cat_video_montage_1797481088807.jpg',
  'free-fire-montage-editing': '/src/assets/images/cat_video_montage_1797481088807.jpg',
  'gaming-thumbnails': '/src/assets/images/cat_thumbnail_design_1797481087647.jpg',
  'gaming-logos': '/src/assets/images/cat_stream_branding_1797481089308.jpg',
  'stream-overlays': '/src/assets/images/cat_stream_branding_1797481089308.jpg',
  'motion-graphics': '/src/assets/images/cat_motion_graphics_1797481088706.jpg',
};

export const HomePage: React.FC<{ onSelectCategory?: (categoryId: string) => void }> = ({
  onSelectCategory,
}) => {
  const {
    t,
    language,
    setLanguage,
    navigate,
    categories,
    services,
    sellersById,
    platformSettings,
    firebaseUser,
    setAuthModalOpen,
    setAuthMode,
    setDashboardPersona,
  } = useApp();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const featuredShowcases = [
    {
      id: 'free-fire-montage-editing',
      title: 'Free Fire Montage & Video Editing',
      subtitle: 'Beat-synced velocity cuts, SFX, and retention-focused YouTube edits.',
      image: '/src/assets/images/cat_video_montage_1797481088807.jpg',
    },
    {
      id: 'gaming-thumbnails',
      title: 'High-CTR Gaming Thumbnails',
      subtitle: 'Custom 3D character lighting, scene compositing, and bold focal layouts.',
      image: '/src/assets/images/cat_thumbnail_design_1797481087647.jpg',
    },
    {
      id: 'stream-overlays',
      title: 'Esports Logos & Stream Overlays',
      subtitle: 'Team emblems, OBS webcam frames, channel banners, and alert kits.',
      image: '/src/assets/images/cat_stream_branding_1797481089308.jpg',
    },
    {
      id: 'motion-graphics',
      title: '3D Intros & Motion Graphics',
      subtitle: 'Kinetic channel openers, HUD transitions, and custom broadcast stingers.',
      image: '/src/assets/images/cat_motion_graphics_1797481088706.jpg',
    },
  ];

  const handleBecomeCreator = () => {
    if (!firebaseUser) {
      setAuthMode('signup');
      setAuthModalOpen(true);
      return;
    }
    setDashboardPersona('seller');
    navigate('dashboard');
  };

  return (
    <main className="pb-20 md:pb-12">
      {platformSettings.announcementBanner && (
        <div className="border-b border-cyan-400/20 bg-cyan-950/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 text-xs sm:text-sm text-cyan-200 flex items-center justify-between gap-4">
            <span>{platformSettings.announcementBanner}</span>
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="text-cyan-300 font-semibold hover:underline shrink-0"
            >
              Browse Services
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20 grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-cyan-300">{t.heroTag}</span>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D1322] border border-white/10">
                <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    language === 'en' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('bn')}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    language === 'bn' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-white leading-[1.08] text-balance">
              {language === 'bn' ? t.heroHeadline : platformSettings.promoHeadline || t.heroHeadline}
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              {language === 'bn' ? t.heroSub : platformSettings.promoSubtext || t.heroSub}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('explore')}
                className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>{t.exploreServices}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleBecomeCreator}
                className="px-6 py-3 rounded-xl border border-cyan-400/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                {t.becomeCreator}
              </button>
            </div>

            <p className="text-xs text-slate-400 pt-1">{t.freePlatformNote}</p>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="relative w-full rounded-2xl border border-white/15 bg-[#0D1322] overflow-hidden min-h-[260px] lg:h-full">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_creator_studio_1797481087704.jpg"
                  alt="FRAGZIVO gaming creator editing suite with montage timeline and studio lighting"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-violet-950/60 via-[#0D1322] to-cyan-950/60 flex items-center justify-center p-8 text-center">
                  <span className="text-sm font-semibold text-slate-200">FRAGZIVO Creator Studio</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#060913]/90 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-4 inset-x-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                <span>Free Fire · YouTube · Esports Creators</span>
                <span aria-hidden="true" className="hidden sm:inline text-slate-500">·</span>
                <span>0% Platform Commission in Phase 1</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Creative Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">{t.categoriesTitle}</h2>
            <p className="text-sm text-slate-400">{t.categoriesSub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="text-sm font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 shrink-0"
          >
            <span>View all {categories.filter((c) => c.active).length} categories</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredShowcases.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectCategory?.(item.id);
                navigate('explore');
              }}
              className="group text-left rounded-xl border border-white/10 bg-[#0D1322] overflow-hidden hover:border-cyan-400/40 transition-colors"
            >
              <div className="aspect-[4/3] bg-[#121A2F] overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.subtitle}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {categories
            .filter((c) => c.active)
            .map((cat) => (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => {
                  onSelectCategory?.(cat.categoryId);
                  navigate('explore');
                }}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-white/10 bg-[#0D1322]/70 hover:border-violet-400/40 hover:bg-[#121A2F] text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-100 truncate">
                    {language === 'bn' && cat.nameBn ? cat.nameBn : cat.name}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {CATEGORY_VISUALS[cat.categoryId] ? 'Featured Discipline' : 'Creator Service'}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
              </button>
            ))}
        </div>
      </section>

      {/* Live Marketplace Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6 border-t border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white">{t.liveServicesTitle}</h2>
            <p className="text-sm text-slate-400 mt-1">{t.liveServicesSub}</p>
          </div>
          <button
            type="button"
            onClick={handleBecomeCreator}
            className="px-4 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            {t.publishFirstService}
          </button>
        </div>

        {services.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-8 text-center space-y-4">
            <Sparkles className="w-7 h-7 text-cyan-300 mx-auto" aria-hidden="true" />
            <div className="space-y-1 max-w-lg mx-auto">
              <h3 className="text-base font-bold text-white">Real Marketplace Listings Appear Here</h3>
              <p className="text-sm text-slate-400">{t.noServicesYet}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleBecomeCreator}
                className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white"
              >
                {t.publishFirstService}
              </button>
              <button
                type="button"
                onClick={() => navigate('support')}
                className="px-5 py-2.5 rounded-xl border border-white/15 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                Read Creator Guidelines
              </button>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.slice(0, 6).map((svc) => (
              <ServiceCard key={svc.serviceId} service={svc} seller={sellersById[svc.sellerId]} />
            ))}
          </div>
        )}
      </section>

      {/* Transparent Direct Payment & Safety Model */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-6 sm:p-8 grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-2">
            <div className="flex items-center gap-2 text-cyan-300 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t.directPaymentTitle}</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{t.directPaymentDesc}</p>
          </div>
          <div className="md:col-span-4 flex md:justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('legal')}
              className="px-4 py-2.5 rounded-xl border border-white/15 hover:border-cyan-400/40 text-xs font-semibold text-white"
            >
              Payment Responsibility Notice
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
