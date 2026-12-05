import React, { Suspense, lazy, useState, useEffect } from 'react';
import { Sparkles, AlertTriangle } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/PWAInstallPrompt';
import {
  HowItWorksSection,
  CelebrationCategoriesShowcaseSection,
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
import {
  CelebrationCategorySlug,
  evaluateWebsiteStudioEntitlements,
} from './data/membershipArchitecture';
import { getCelebrationProfile } from './data/celebrationProfiles';
import { buildResolvedWebsiteStudioConfig } from './utils/websiteStudioEngine';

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
const PublicGuestRsvpView = lazy(() =>
  import('./components/PublicGuestRsvpView').then((m) => ({ default: m.PublicGuestRsvpView }))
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
  'guest-rsvp',
  'super-admin',
]);

interface ResolvedLocationRoute {
  tab: AppRouteTab;
  slug?: string;
  routePrefix?: 'w' | 'c';
}

function resolveRouteFromLocation(): ResolvedLocationRoute {
  if (typeof window === 'undefined') return { tab: 'home' };
  const exactPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const rawPath = exactPath.toLowerCase();
  const searchParams = new URLSearchParams(window.location.search);
  const queryRsvpToken = searchParams.get('rsvp')?.trim();

  if (queryRsvpToken) {
    return { tab: 'guest-rsvp', slug: queryRsvpToken };
  }

  // Tokenized Privacy-Protected Guest RSVP route: /rsvp/:token
  if (rawPath.startsWith('rsvp/')) {
    const tokenPart = exactPath.slice(5).split('/')[0]?.trim();
    if (tokenPart) {
      return { tab: 'guest-rsvp', slug: tokenPart };
    }
  }

  // Dynamic multi-tenant celebration route: /w/:slug, /c/:slug, or /demo/:slug
  if (rawPath.startsWith('c/')) {
    const parts = rawPath.split('/');
    const slug = normalizeCoupleSlug(parts[1] || 'rahul-priya');
    return { tab: 'wedding-page', slug: slug || 'rahul-priya', routePrefix: 'c' };
  }

  if (rawPath.startsWith('w/') || rawPath.startsWith('demo/')) {
    const parts = rawPath.split('/');
    const slug = normalizeCoupleSlug(parts[1] || 'aarav-ananya');
    return { tab: 'wedding-page', slug: slug || 'aarav-ananya', routePrefix: 'w' };
  }

  // Dynamic Web-Based Digital Invitation Card route: /card/:cardSlug
  if (rawPath.startsWith('card/') || rawPath.startsWith('invite/')) {
    const parts = rawPath.split('/');
    const cardSlug = normalizeCoupleSlug(parts[1] || 'aarav-ananya-main-wedding');
    return { tab: 'wedding-card-view', slug: cardSlug || 'aarav-ananya-main-wedding' };
  }

  if (rawPath === 'demo') {
    return { tab: 'wedding-page', slug: 'aarav-ananya', routePrefix: 'w' };
  }

  if (rawPath === 'onboarding') {
    return { tab: 'create' };
  }

  if (rawPath === 'super-admin' || rawPath === 'admin') {
    return { tab: 'super-admin' };
  }

  if (!rawPath) {
    const hashSlug = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    if (hashSlug.startsWith('c/')) {
      const s = normalizeCoupleSlug(hashSlug.slice(2));
      return { tab: 'wedding-page', slug: s || 'rahul-priya', routePrefix: 'c' };
    }
    if (hashSlug.startsWith('w/')) {
      const s = normalizeCoupleSlug(hashSlug.slice(2));
      return { tab: 'wedding-page', slug: s || 'aarav-ananya', routePrefix: 'w' };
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
    managedThemes,
    membershipPlans,
    getUserMembershipForWedding,
    getWeddingBySlug,
    setActiveWeddingBySlug,
    updateThemeConfig,
    incrementVisitCount,
    recordCardInvitationVisit,
  } = useTenant();

  const [routeState, setRouteState] = useState<ResolvedLocationRoute>(() =>
    resolveRouteFromLocation()
  );
  const [selectedOnboardingCategory, setSelectedOnboardingCategory] = useState<
    CelebrationCategorySlug | undefined
  >(undefined);

  const activeTab = routeState.tab;
  const activeSlug = routeState.slug || activeWedding.slug || 'aarav-ananya';
  const matchedWedding = getWeddingBySlug(activeSlug);
  const activeRoutePrefix: 'w' | 'c' =
    routeState.routePrefix ||
    (matchedWedding && getCelebrationProfile(matchedWedding.celebrationCategory).slug !== 'wedding'
      ? 'c'
      : 'w');

  useEffect(() => {
    if ((activeTab === 'wedding-page' || activeTab === 'demo') && matchedWedding) {
      const catTitle = getCelebrationProfile(matchedWedding.celebrationCategory).title;
      const { theme, config } = buildResolvedWebsiteStudioConfig(
        matchedWedding,
        managedThemes
      );
      const mem = getUserMembershipForWedding(matchedWedding.id || 'wedding_aarav_ananya');
      const ent = evaluateWebsiteStudioEntitlements(mem, membershipPlans);
      applyDocumentSeoMetadata(activeTab, {
        coupleNames: matchedWedding.coupleNames,
        partnerOne: matchedWedding.partnerOne,
        partnerTwo: matchedWedding.partnerTwo,
        slug: activeSlug,
        celebrationCategory: catTitle,
        celebrationTitle: config.celebrationTitle,
        weddingDate: matchedWedding.weddingDate,
        city: matchedWedding.city,
        venue: matchedWedding.venue,
        routePrefix: activeRoutePrefix,
        welcomeNote: matchedWedding.welcomeNote,
        heroImage: matchedWedding.heroImage,
        visibility: matchedWedding.privacy?.visibility,
        publicationStatus: matchedWedding.publicationStatus,
        hideVenue: matchedWedding.privacy?.hideVenue,
        themePrimaryColor: config.primaryColor || theme.primaryColor,
        themeAccentColor: config.accentColor || theme.accentColor,
        themeSurfaceBg: theme.surfaceBg,
        isDarkTheme: theme.isDarkTheme,
        websiteIdentity: config.websiteIdentity,
        canUseCustomHeaderLogo: ent.canUseCustomHeaderLogo,
        canUseCoutureMonogramStyles: ent.canUseCoutureMonogramStyles,
      });
    } else {
      applyDocumentSeoMetadata(activeTab);
    }
  }, [
    activeTab,
    activeSlug,
    activeRoutePrefix,
    matchedWedding,
    managedThemes,
    membershipPlans,
    getUserMembershipForWedding,
  ]);

  useEffect(() => {
    const handlePopState = () => {
      setRouteState(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToTab = (
    tab: AppRouteTab,
    slugOverride?: string,
    routePrefixOverride?: 'w' | 'c'
  ) => {
    if (tab === 'demo' || tab === 'wedding-page') {
      const targetSlug = normalizeCoupleSlug(slugOverride || activeWedding.slug || 'aarav-ananya');
      const targetWedding = getWeddingBySlug(targetSlug);
      const prefix: 'w' | 'c' =
        routePrefixOverride ||
        (targetWedding && getCelebrationProfile(targetWedding.celebrationCategory).slug !== 'wedding'
          ? 'c'
          : 'w');

      setActiveWeddingBySlug(targetSlug);
      incrementVisitCount(targetSlug);
      setRouteState({ tab: 'wedding-page', slug: targetSlug, routePrefix: prefix });
      if (typeof window !== 'undefined') {
        const targetPath = `/${prefix}/${targetSlug}`;
        if (window.location.pathname !== targetPath) {
          window.history.pushState(
            { tab: 'wedding-page', slug: targetSlug, routePrefix: prefix },
            '',
            targetPath
          );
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

  const handleOpenOnboardingForCategory = (categorySlug?: CelebrationCategorySlug) => {
    setSelectedOnboardingCategory(categorySlug);
    navigateToTab('create');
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
  const isStudioRoute = activeTab === 'create';
  const isPublicCelebrationRoute =
    activeTab === 'wedding-page' || activeTab === 'demo';

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#FAF7F2] text-[#262626] font-sans ${
        isStudioRoute ? 'h-dvh overflow-hidden' : ''
      }`}
    >
      {/* Mandatory Preview Deployment Notice Banner */}
      <div
        role="status"
        aria-label="Preview Version — Payments Disabled"
        className="bg-[#1F1A1C] text-[#FAF7F2] border-b border-[#B89A5E]/40 px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs text-center flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 shrink-0"
      >
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#782F40] text-[#FAF7F2] font-bold tracking-wide uppercase text-[10px] sm:text-[11px]">
          <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#E9D7B9] shrink-0" />
          <span>Preview Version — Payments Disabled</span>
        </span>
        <span className={`text-[#E5DDD0] ${isStudioRoute ? 'hidden md:inline' : ''}`}>
          Real UPI payments, membership purchases, and production QR modifications are disabled. Synthetic demonstration records use non-payable simulated QR codes for testing only.
        </span>
      </div>

      {/* Platform Maintenance Mode Banner (Configured from /super-admin) */}
      {platformSettings.maintenanceMode && (
        <div className="bg-amber-900 text-amber-50 px-4 py-2 text-xs text-center flex items-center justify-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>{platformSettings.maintenanceMessage}</span>
        </div>
      )}

      {/* Active Platform Announcements Banner (Hidden on standalone public celebration websites) */}
      {!isPublicCelebrationRoute &&
        activeAnnouncements.map((ann) => (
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

      {activeTab !== 'super-admin' &&
        activeTab !== 'create' &&
        !isPublicCelebrationRoute && (
          <Navbar
            activeTab={activeTab}
            onNavigate={(t) => {
              if (t === 'create') {
                setSelectedOnboardingCategory(undefined);
              }
              navigateToTab(t);
            }}
          />
        )}

      <main className={`flex-1 ${isStudioRoute ? 'min-h-0 flex flex-col' : ''}`}>
        <ErrorBoundary>
          <Suspense fallback={<SectionLoadingFallback />}>
            <div
              key={
                isPublicCelebrationRoute ||
                activeTab === 'wedding-card-view' ||
                activeTab === 'guest-rsvp'
                  ? `${activeTab}-${activeSlug}`
                  : activeTab
              }
              className={`shagun-anim-fade-in ${isStudioRoute ? 'flex-1 min-h-0 flex flex-col' : ''}`}
            >
              {activeTab === 'home' && (
              <>
                <Hero
                  onCreatePage={() => handleOpenOnboardingForCategory(undefined)}
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                  onExplorePricing={() => navigateToTab('pricing')}
                />
                <HowItWorksSection
                  onCreatePage={() => handleOpenOnboardingForCategory(undefined)}
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                />
                <CelebrationCategoriesShowcaseSection
                  seededDemos={weddings}
                  onSelectCategoryToCreate={(catSlug) => handleOpenOnboardingForCategory(catSlug)}
                  onPreviewCelebration={(slug, isWedding) =>
                    navigateToTab('wedding-page', slug, isWedding ? 'w' : 'c')
                  }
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
                  onCreatePage={() => handleOpenOnboardingForCategory(undefined)}
                  onExploreDemo={() => navigateToTab('wedding-page', activeWedding.slug)}
                />
                <CelebrationCategoriesShowcaseSection
                  seededDemos={weddings}
                  onSelectCategoryToCreate={(catSlug) => handleOpenOnboardingForCategory(catSlug)}
                  onPreviewCelebration={(slug, isWedding) =>
                    navigateToTab('wedding-page', slug, isWedding ? 'w' : 'c')
                  }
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
                onOpenCreateModal={() => handleOpenOnboardingForCategory(undefined)}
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
                  onOpenCreateStudio={() => handleOpenOnboardingForCategory(undefined)}
                  onOpenPlatformHome={() => navigateToTab('home')}
                  onOpenDashboard={() => {
                    setActiveWeddingBySlug(matchedWedding.slug);
                    navigateToTab('dashboard');
                  }}
                  onSwitchCoupleSlug={(slug) => navigateToTab('wedding-page', slug)}
                  onOpenWebInvitationCard={(cardSlug) =>
                    navigateToTab('wedding-card-view', cardSlug)
                  }
                />
              ) : (
                <section className="max-w-3xl mx-auto px-4 py-16">
                  <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-5">
                    <div className="text-xs font-semibold text-[#782F40] uppercase tracking-wider">
                      Celebration URL Available · /{activeRoutePrefix}/{activeSlug}
                    </div>
                    <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
                      No Celebration Website Found at /{activeRoutePrefix}/{activeSlug}
                    </h1>
                    <p className="text-sm text-[#262626]/75 max-w-lg mx-auto">
                      The personalised URL{' '}
                      <code>
                        /{activeRoutePrefix}/{activeSlug}
                      </code>{' '}
                      is currently available! Explore one of our live multi-celebration demonstration pages below or claim this URL in the onboarding wizard.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      {weddings.map((w) => {
                        const p = getCelebrationProfile(w.celebrationCategory);
                        const prefix = p.slug === 'wedding' ? 'w' : 'c';
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => navigateToTab('wedding-page', w.slug, prefix)}
                            className="px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer"
                          >
                            {w.coupleNames} · {p.shortTag} (/{prefix}/{w.slug})
                          </button>
                        );
                      })}
                    </div>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => handleOpenOnboardingForCategory(undefined)}
                        className="px-6 py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                      >
                        Claim /{activeRoutePrefix}/{activeSlug} in Onboarding Wizard →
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
                onNavigateToStudio={() => handleOpenOnboardingForCategory(undefined)}
                onNavigateToDemo={(slug) => navigateToTab('wedding-page', slug)}
                onNavigateToDashboard={() => navigateToTab('dashboard')}
                onNavigateToSuperAdmin={() => navigateToTab('super-admin')}
              />
            )}

            {activeTab === 'create' && (
              <CreateWeddingView
                demoData={activeWedding}
                initialCategory={selectedOnboardingCategory}
                onViewLiveDemo={(slug) => navigateToTab('wedding-page', slug)}
                onOpenDashboard={() => navigateToTab('dashboard')}
                onBackHome={() => navigateToTab('home')}
              />
            )}

            {activeTab === 'dashboard' && (
              <CoupleDashboard
                onOpenPublicWeddingPage={(slug) => navigateToTab('wedding-page', slug)}
                onStartNewOnboarding={() => handleOpenOnboardingForCategory(undefined)}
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

            {activeTab === 'guest-rsvp' && (
              <PublicGuestRsvpView
                rsvpToken={routeState.slug || ''}
                onOpenCelebration={(slug, isWedding) =>
                  navigateToTab('wedding-page', slug, isWedding ? 'w' : 'c')
                }
                onBackHome={() => navigateToTab('home')}
              />
            )}

            {activeTab === 'super-admin' && (
              <SuperAdminPanel
                onBackHome={() => navigateToTab('home')}
                onPreviewWeddingSlug={(slug) => navigateToTab('wedding-page', slug)}
              />
            )}
            </div>
          </Suspense>
        </ErrorBoundary>
      </main>

      {activeTab !== 'super-admin' &&
        activeTab !== 'create' &&
        !isPublicCelebrationRoute && (
          <Footer onNavigate={(t) => navigateToTab(t)} />
        )}
      <OfflineIndicator />
    </div>
  );
}

export default App;
