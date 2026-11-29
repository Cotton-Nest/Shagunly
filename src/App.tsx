import React, { Suspense, lazy, useState, useEffect } from 'react';
import { Sparkles, AlertTriangle } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/PWAInstallPrompt';
import {
  HowItWorksSection,
  BenefitsForCouplesAndGuestsSection,
  InteractiveHomepagePreviewSection,
  WeddingThemeShowcaseSection,
  TransparentServiceFeeSection,
  FaqSection,
} from './components/LandingSections';
import {
  AppRouteTab,
  applyDocumentSeoMetadata,
  getRoutePath,
} from './data/seoRoutes';
import { useTenant } from './context/TenantContext';
import { normalizeCoupleSlug } from './utils/slugEngine';

// Lazy-loaded interactive route views for code splitting & fast initial load
const DemoWeddingView = lazy(() =>
  import('./components/DemoWeddingView').then((m) => ({ default: m.DemoWeddingView }))
);
const CreateWeddingView = lazy(() =>
  import('./components/CreateWeddingModal').then((m) => ({ default: m.CreateWeddingView }))
);
const LoginView = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.LoginView }))
);
const CoupleDashboard = lazy(() =>
  import('./components/CoupleDashboard').then((m) => ({ default: m.CoupleDashboard }))
);
const SuperAdminPanel = lazy(() =>
  import('./components/SuperAdminPanel').then((m) => ({ default: m.SuperAdminPanel }))
);
const PublicWeddingCardView = lazy(() =>
  import('./components/PublicWeddingCardView').then((m) => ({ default: m.PublicWeddingCardView }))
);
const MembershipPricingView = lazy(() =>
  import('./components/MembershipPricingView').then((m) => ({ default: m.MembershipPricingView }))
);

const VALID_URL_TABS = new Set<AppRouteTab>([
  'home',
  'how-it-works',
  'pricing',
  'themes',
  'demo',
  'faqs',
  'login',
  'create',
  'dashboard',
  'wedding-page',
  'wedding-card-view',
  'super-admin',
]);

interface ResolvedLocationRoute {
  tab: AppRouteTab;
  slug?: string;
}

function resolveRouteFromLocation(): ResolvedLocationRoute {
  if (typeof window === 'undefined') return { tab: 'home' };
  const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();

  // Dynamic multi-tenant wedding route: /w/:slug or /demo/:slug
  if (rawPath.startsWith('w/') || rawPath.startsWith('demo/')) {
    const parts = rawPath.split('/');
    const slug = normalizeCoupleSlug(parts[1] || 'aarav-ananya');
    return { tab: 'wedding-page', slug: slug || 'aarav-ananya' };
  }

  // Dynamic Web-Based Digital Wedding Card Invitation route: /card/:cardSlug
  if (rawPath.startsWith('card/') || rawPath.startsWith('invite/')) {
    const parts = rawPath.split('/');
    const cardSlug = normalizeCoupleSlug(parts[1] || 'aarav-ananya-main-wedding');
    return { tab: 'wedding-card-view', slug: cardSlug || 'aarav-ananya-main-wedding' };
  }

  if (rawPath === 'demo') {
    return { tab: 'wedding-page', slug: 'aarav-ananya' };
  }

  if (rawPath === 'onboarding') {
    return { tab: 'create' };
  }

  if (rawPath === 'super-admin' || rawPath === 'admin') {
    return { tab: 'super-admin' };
  }

  if (!rawPath) {
    const hashSlug = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    if (hashSlug.startsWith('w/')) {
      const s = normalizeCoupleSlug(hashSlug.slice(2));
      return { tab: 'wedding-page', slug: s || 'aarav-ananya' };
    }
    if (VALID_URL_TABS.has(hashSlug as AppRouteTab)) {
      return { tab: hashSlug as AppRouteTab };
    }
    return { tab: 'home' };
  }

  if (VALID_URL_TABS.has(rawPath as AppRouteTab)) {
    return { tab: rawPath as AppRouteTab };
  }

  return { tab: 'home' };
}

const SectionLoadingFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
    <div className="rounded-2xl border border-[#E4D5C3] bg-white p-10 text-center space-y-2.5">
      <div className="font-serif-luxury text-2xl font-semibold text-[#782F40]">
        Preparing ShagunShri Celebration View...
      </div>
      <p className="font-serif-luxury font-semibold italic text-[17px] text-[#9C6A2C] tracking-[0.025em]">
        Shagun se sapno tak...
      </p>
    </div>
  </div>
);

export function App() {
  const {
    weddings,
    activeWedding,
    announcements,
    platformSettings,
    getWeddingBySlug,
    setActiveWeddingBySlug,
    updateThemeConfig,
    incrementVisitCount,
    recordCardInvitationVisit,
  } = useTenant();

  const [routeState, setRouteState] = useState<ResolvedLocationRoute>(() =>
    resolveRouteFromLocation()
  );

  const activeTab = routeState.tab;
  const activeSlug = routeState.slug || activeWedding.slug || 'aarav-ananya';
  const matchedWedding = getWeddingBySlug(activeSlug);

  useEffect(() => {
    if (activeTab === 'wedding-page' || activeTab === 'demo') {
      applyDocumentSeoMetadata(activeTab, {
        coupleNames: matchedWedding?.coupleNames,
        slug: activeSlug,
        welcomeNote: matchedWedding?.welcomeNote,
        visibility: matchedWedding?.privacy?.visibility,
      });
    } else {
      applyDocumentSeoMetadata(activeTab);
    }
  }, [activeTab, activeSlug, matchedWedding]);

  useEffect(() => {
    const handlePopState = () => {
      setRouteState(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToTab = (tab: AppRouteTab, slugOverride?: string) => {
    if (tab === 'demo' || tab === 'wedding-page') {
      const targetSlug = normalizeCoupleSlug(slugOverride || activeWedding.slug || 'aarav-ananya');
      setActiveWeddingBySlug(targetSlug);
      incrementVisitCount(targetSlug);
      setRouteState({ tab: 'wedding-page', slug: targetSlug });
      if (typeof window !== 'undefined') {
        const targetPath = `/w/${targetSlug}`;
        if (window.location.pathname !== targetPath) {
          window.history.pushState({ tab: 'wedding-page', slug: targetSlug }, '', targetPath);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (tab === 'wedding-card-view') {
      const targetCardSlug = normalizeCoupleSlug(
        slugOverride || `${activeWedding.slug}-main-wedding`
      );
      recordCardInvitationVisit(targetCardSlug);
      setRouteState({ tab: 'wedding-card-view', slug: targetCardSlug });
      if (typeof window !== 'undefined') {
        const targetPath = `/card/${targetCardSlug}`;
        if (window.location.pathname !== targetPath) {
          window.history.pushState(
            { tab: 'wedding-card-view', slug: targetCardSlug },
            '',
            targetPath
          );
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setRouteState({ tab });
    if (typeof window !== 'undefined') {
      const targetPath = getRoutePath(tab);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ tab }, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectThemeOnHome = (themeId: string) => {
    if (activeWedding.id) {
      updateThemeConfig(activeWedding.id, {}, themeId);
    }
  };

  const handlePreviewThemeInDemo = (themeId: string) => {
    handleSelectThemeOnHome(themeId);
    navigateToTab('wedding-page', activeWedding.slug);
  };

  const activeAnnouncements = announcements.filter((a) => a.isEnabled);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#262626] font-sans">
      {/* Platform Maintenance Mode Banner (Configured from /super-admin) */}
      {platformSettings.maintenanceMode && (
        <div className="bg-amber-900 text-amber-50 px-4 py-2 text-xs text-center flex items-center justify-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>{platformSettings.maintenanceMessage}</span>
        </div>
      )}

      {/* Active Platform Announcements Banner (Configured from /super-admin) */}
      {activeAnnouncements.map((ann) => (
        <div
          key={ann.id}
          className={`px-4 py-2 text-xs text-center flex items-center justify-center gap-2 ${
            ann.bannerColor === 'maroon'
              ? 'bg-[#782F40] text-[#FAF7F2]'
              : ann.bannerColor === 'gold'
                ? 'bg-[#B89A5E] text-[#1A1417]'
                : ann.bannerColor === 'emerald'
                  ? 'bg-emerald-900 text-emerald-50'
                  : 'bg-[#262626] text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>
            <strong>{ann.title}:</strong> {ann.description}
          </span>
        </div>
      ))}

      {activeTab !== 'super-admin' && (
        <Navbar activeTab={activeTab} onNavigate={(t) => navigateToTab(t)} />
      )}

      <main className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<SectionLoadingFallback />}>
            {activeTab === 'home' && (
              <>
                <Hero
                  onCreatePage={() => navigateToTab('create')}
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                  onExplorePricing={() => navigateToTab('pricing')}
                />
                <HowItWorksSection
                  onCreatePage={() => navigateToTab('create')}
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                />
                <BenefitsForCouplesAndGuestsSection />
                <InteractiveHomepagePreviewSection
                  demoData={activeWedding}
                  onSelectTheme={handleSelectThemeOnHome}
                  onOpenFullDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                />
                <WeddingThemeShowcaseSection
                  activeThemeId={activeWedding.themeId}
                  onPreviewThemeInDemo={handlePreviewThemeInDemo}
                />
                <TransparentServiceFeeSection
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                  onExplorePricing={() => navigateToTab('pricing')}
                />
                <FaqSection />
              </>
            )}

            {activeTab === 'how-it-works' && (
              <>
                <HowItWorksSection
                  onCreatePage={() => navigateToTab('create')}
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                />
                <BenefitsForCouplesAndGuestsSection />
                <TransparentServiceFeeSection
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                  onExplorePricing={() => navigateToTab('pricing')}
                />
              </>
            )}

            {activeTab === 'pricing' && (
              <MembershipPricingView
                onNavigateDashboard={() => navigateToTab('dashboard')}
                onOpenCreateModal={() => navigateToTab('create')}
              />
            )}

            {activeTab === 'themes' && (
              <>
                <WeddingThemeShowcaseSection
                  activeThemeId={activeWedding.themeId}
                  onPreviewThemeInDemo={handlePreviewThemeInDemo}
                />
                <InteractiveHomepagePreviewSection
                  demoData={activeWedding}
                  onSelectTheme={handleSelectThemeOnHome}
                  onOpenFullDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                />
              </>
            )}

            {(activeTab === 'demo' || activeTab === 'wedding-page') &&
              (matchedWedding ? (
                <DemoWeddingView
                  demoData={matchedWedding}
                  onSelectTheme={handleSelectThemeOnHome}
                  onOpenCreateStudio={() => navigateToTab('create')}
                  onOpenDashboard={() => {
                    setActiveWeddingBySlug(matchedWedding.slug);
                    navigateToTab('dashboard');
                  }}
                  onSwitchCoupleSlug={(slug) => navigateToTab('wedding-page', slug)}
                />
              ) : (
                <section className="max-w-3xl mx-auto px-4 py-16">
                  <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-5">
                    <div className="text-xs font-semibold text-[#782F40] uppercase tracking-wider">
                      Wedding URL Available · /w/{activeSlug}
                    </div>
                    <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
                      No Wedding Website Found at /w/{activeSlug}
                    </h1>
                    <p className="text-sm text-[#262626]/75 max-w-lg mx-auto">
                      The personalised URL <code>/w/{activeSlug}</code> is currently available!
                      Explore one of our active demonstration couple websites below or claim this
                      URL in the 10-step onboarding wizard.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      {weddings.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => navigateToTab('wedding-page', w.slug)}
                          className="px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer"
                        >
                          Visit {w.coupleNames} (/w/{w.slug})
                        </button>
                      ))}
                    </div>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => navigateToTab('create')}
                        className="px-6 py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                      >
                        Claim /w/{activeSlug} in Onboarding Wizard →
                      </button>
                    </div>
                  </div>
                </section>
              ))}

            {activeTab === 'faqs' && (
              <>
                <FaqSection />
                <TransparentServiceFeeSection
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                  onExplorePricing={() => navigateToTab('pricing')}
                />
              </>
            )}

            {activeTab === 'login' && (
              <LoginView
                onNavigateToStudio={() => navigateToTab('create')}
                onNavigateToDemo={(slug) => navigateToTab('wedding-page', slug)}
                onNavigateToDashboard={() => navigateToTab('dashboard')}
                onNavigateToSuperAdmin={() => navigateToTab('super-admin')}
              />
            )}

            {activeTab === 'create' && (
              <CreateWeddingView
                demoData={activeWedding}
                onViewLiveDemo={(slug) => navigateToTab('wedding-page', slug)}
                onOpenDashboard={() => navigateToTab('dashboard')}
              />
            )}

            {activeTab === 'dashboard' && (
              <CoupleDashboard
                onOpenPublicWeddingPage={(slug) => navigateToTab('wedding-page', slug)}
                onStartNewOnboarding={() => navigateToTab('create')}
                onOpenWebInvitationCard={(cardSlug) =>
                  navigateToTab('wedding-card-view', cardSlug)
                }
                onNavigatePricing={() => navigateToTab('pricing')}
              />
            )}

            {activeTab === 'wedding-card-view' && (
              <PublicWeddingCardView
                cardSlug={activeSlug}
                onVisitWeddingWebsite={(wSlug) => navigateToTab('wedding-page', wSlug)}
                onSwitchCardSlug={(cSlug) => navigateToTab('wedding-card-view', cSlug)}
                onOpenDashboard={() => navigateToTab('dashboard')}
              />
            )}

            {activeTab === 'super-admin' && (
              <SuperAdminPanel
                onBackHome={() => navigateToTab('home')}
                onPreviewWeddingSlug={(slug) => navigateToTab('wedding-page', slug)}
              />
            )}
          </Suspense>
        </ErrorBoundary>
      </main>

      {activeTab !== 'super-admin' && <Footer onNavigate={(t) => navigateToTab(t)} />}
      <OfflineIndicator />
    </div>
  );
}

export default App;
