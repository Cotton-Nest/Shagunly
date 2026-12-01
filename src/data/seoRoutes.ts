import { BRAND_CONFIG } from '../config/brandConfig';
import type {
  PublicationStatusType,
  WebsiteIdentityConfig,
  WebsiteVisibilityType,
} from './shagunlyData';
import { resolveCelebrationBrowserMetadata } from '../utils/celebrationBrandingEngine';

export type AppRouteTab =
  | 'home'
  | 'how-it-works'
  | 'themes'
  | 'pricing'
  | 'demo'
  | 'faqs'
  | 'login'
  | 'create'
  | 'dashboard'
  | 'wedding-page'
  | 'wedding-card-view'
  | 'guest-rsvp'
  | 'super-admin';

export type PublicRouteSlug =
  | 'home'
  | 'how-it-works'
  | 'themes'
  | 'pricing'
  | 'demo'
  | 'faqs'
  | 'login'
  | 'create'
  | 'dashboard'
  | 'super-admin';

export interface RouteSeoMetadata {
  tab: AppRouteTab;
  path: string;
  title: string;
  description: string;
}

export const PUBLIC_SUBROUTES: ReadonlyArray<Exclude<PublicRouteSlug, 'home'>> = [
  'how-it-works',
  'themes',
  'pricing',
  'demo',
  'faqs',
  'login',
  'create',
  'dashboard',
  'super-admin',
];

export const ROUTE_SEO_MAP: Record<AppRouteTab, RouteSeoMetadata> = {
  home: {
    tab: 'home',
    path: '/',
    title: `${BRAND_CONFIG.brandName} — ${BRAND_CONFIG.officialTagline} | ${BRAND_CONFIG.primaryPositioning}`,
    description:
      'Every Occasion. Every Celebration. 100% Shagun. 0% Commission. Create personalised celebration websites, digital invitations, and direct UPI gift wishlists on ShagunShri.',
  },
  'how-it-works': {
    tab: 'how-it-works',
    path: '/how-it-works',
    title: `How ${BRAND_CONFIG.brandName} Works — 100% Shagun. 0% Commission.`,
    description:
      'Discover how families create personalised celebration websites and dedicated gift wishlists on ShagunShri, and receive 100% direct UPI Shagun with 0% commission.',
  },
  themes: {
    tab: 'themes',
    path: '/themes',
    title: `Luxury Indian Celebration & Wedding Themes | ${BRAND_CONFIG.brandName}`,
    description:
      'Explore curated luxury Indian celebration website themes on ShagunShri crafted in Royal Heritage, Modern Minimal, Floral Romance, Elegant Sage, and Champagne Luxury styles.',
  },
  pricing: {
    tab: 'pricing',
    path: '/pricing',
    title: `One-Time Memberships & Package Builder — 0% Commission | ${BRAND_CONFIG.brandName}`,
    description:
      'Compare 7 transparent one-time ShagunShri memberships starting with Free Shubh (₹0). No monthly subscription, 100% Shagun, 0% commission, and configurable guest/event add-ons.',
  },
  demo: {
    tab: 'demo',
    path: '/w/aarav-ananya',
    title: `Aarav & Ananya Celebration — Live ${BRAND_CONFIG.brandName} Website`,
    description:
      'Experience Aarav & Ananya’s interactive demonstration celebration website, itinerary, photo gallery, guestbook, direct UPI Shagun, and gift wishlist on ShagunShri.',
  },
  faqs: {
    tab: 'faqs',
    path: '/faqs',
    title: `Frequently Asked Questions — 100% Shagun & One-Time Memberships | ${BRAND_CONFIG.brandName}`,
    description:
      'Answers to common questions about ShagunShri 0% commission direct UPI gifting, Dedicated Gift Wishlists, Digital Bahi-Khata, and 7 one-time membership plans.',
  },
  login: {
    tab: 'login',
    path: '/login',
    title: `Host & Super Admin Authentication | ${BRAND_CONFIG.brandName}`,
    description:
      'Sign in with Firebase Authentication or switch between independent celebration host accounts and the authorized Super Admin test account on ShagunShri.',
  },
  create: {
    tab: 'create',
    path: '/create',
    title: `10-Step Celebration Onboarding Wizard — Create Your Page | ${BRAND_CONFIG.brandName}`,
    description:
      'Build your personalised Indian celebration website (/w/your-slug) and dedicated gift wishlist on ShagunShri for free with our guided onboarding wizard.',
  },
  dashboard: {
    tab: 'dashboard',
    path: '/dashboard',
    title: `Celebration Host Dashboard, Digital Bahi-Khata & Card Studio | ${BRAND_CONFIG.brandName}`,
    description:
      'Manage your personalised ShagunShri celebration website, Digital Invitation Card Studio, gift wishlist, Digital Bahi-Khata UPI reconciliation, and membership limits.',
  },
  'wedding-page': {
    tab: 'wedding-page',
    path: '/w/aarav-ananya',
    title: `Personalised Celebration Website | ${BRAND_CONFIG.brandName}`,
    description:
      'Celebrate our special occasion and explore our story, schedule, photo gallery, guestbook, direct UPI Shagun, and gift wishlist on ShagunShri.',
  },
  'wedding-card-view': {
    tab: 'wedding-card-view',
    path: '/card/aarav-ananya-main-wedding',
    title: `Digital Celebration Invitation — ${BRAND_CONFIG.brandName}`,
    description:
      'View our personalised digital invitation card and explore our celebration wishlist on ShagunShri — Shagun se sapno tak...',
  },
  'guest-rsvp': {
    tab: 'guest-rsvp',
    path: '/rsvp',
    title: `Personal Invitation RSVP — ${BRAND_CONFIG.brandName}`,
    description:
      'Respond privately to your personal ShagunShri celebration invitation and confirm your attendance.',
  },
  'super-admin': {
    tab: 'super-admin',
    path: '/super-admin',
    title: `${BRAND_CONFIG.brandName} Super Admin — Membership, Add-On & Governance Control`,
    description:
      'Dedicated ShagunShri Super Admin dashboard for multi-tenant governance, 7 membership plan management, add-on packages, promotions, revenue reporting, and audit logs.',
  },
};

export function getRoutePath(tab: AppRouteTab, slug?: string, routePrefix: 'w' | 'c' = 'w'): string {
  if ((tab === 'wedding-page' || tab === 'demo') && slug) {
    return `/${routePrefix}/${slug}`;
  }
  if (tab === 'wedding-card-view' && slug) {
    return `/card/${slug}`;
  }
  return ROUTE_SEO_MAP[tab]?.path ?? '/';
}

export function getRouteSeoMetadata(tab: AppRouteTab): RouteSeoMetadata {
  return ROUTE_SEO_MAP[tab] ?? ROUTE_SEO_MAP.home;
}

function setMetaTagContent(
  selector: string,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMetaTag(selector: string): void {
  if (typeof document === 'undefined') return;
  const el = document.head.querySelector<HTMLMetaElement>(selector);
  if (el) el.remove();
}

function setDocumentFaviconHref(href: string): void {
  if (typeof document === 'undefined') return;
  let iconEl = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!iconEl) {
    iconEl = document.createElement('link');
    iconEl.setAttribute('rel', 'icon');
    document.head.appendChild(iconEl);
  }
  if (href.startsWith('data:image/svg+xml')) {
    iconEl.setAttribute('type', 'image/svg+xml');
  } else if (href.endsWith('.svg')) {
    iconEl.setAttribute('type', 'image/svg+xml');
  } else {
    iconEl.removeAttribute('type');
  }
  if (iconEl.getAttribute('href') !== href) {
    iconEl.setAttribute('href', href);
  }
}

export function applyDocumentSeoMetadata(
  tab: AppRouteTab,
  customOptions?: {
    coupleNames?: string;
    partnerOne?: string;
    partnerTwo?: string;
    slug?: string;
    celebrationCategory?: string;
    celebrationTitle?: string;
    weddingDate?: string;
    city?: string;
    venue?: string;
    routePrefix?: 'w' | 'c';
    welcomeNote?: string;
    heroImage?: string;
    visibility?: WebsiteVisibilityType;
    publicationStatus?: PublicationStatusType;
    hideVenue?: boolean;
    themePrimaryColor?: string;
    themeAccentColor?: string;
    themeSurfaceBg?: string;
    isDarkTheme?: boolean;
    websiteIdentity?: Partial<WebsiteIdentityConfig>;
    canUseCustomHeaderLogo?: boolean;
    canUseCoutureMonogramStyles?: boolean;
    explicitPublicIndexing?: boolean;
  }
): void {
  if (typeof document === 'undefined') return;
  const baseMeta = getRouteSeoMetadata(tab);

  const isWeddingPage = tab === 'wedding-page' || tab === 'demo';
  const prefix = customOptions?.routePrefix || 'w';
  const path =
    isWeddingPage && customOptions?.slug ? `/${prefix}/${customOptions.slug}` : baseMeta.path;

  const celebrationMeta =
    isWeddingPage && customOptions
      ? resolveCelebrationBrowserMetadata({
          coupleNames: customOptions.coupleNames,
          partnerOne: customOptions.partnerOne,
          partnerTwo: customOptions.partnerTwo,
          celebrationCategory: customOptions.celebrationCategory,
          celebrationTitle: customOptions.celebrationTitle,
          weddingDate: customOptions.weddingDate,
          city: customOptions.city,
          venue: customOptions.venue,
          welcomeNote: customOptions.welcomeNote,
          heroImage: customOptions.heroImage,
          slug: customOptions.slug,
          routePrefix: prefix,
          visibility: customOptions.visibility,
          publicationStatus: customOptions.publicationStatus,
          hideVenue: customOptions.hideVenue,
          themePrimaryColor: customOptions.themePrimaryColor,
          themeAccentColor: customOptions.themeAccentColor,
          themeSurfaceBg: customOptions.themeSurfaceBg,
          isDarkTheme: customOptions.isDarkTheme,
          websiteIdentity: customOptions.websiteIdentity,
          canUseCustomHeaderLogo: customOptions.canUseCustomHeaderLogo,
          canUseCoutureMonogramStyles: customOptions.canUseCoutureMonogramStyles,
        })
      : null;

  const title = celebrationMeta ? celebrationMeta.title : baseMeta.title;
  const description = celebrationMeta ? celebrationMeta.description : baseMeta.description;
  const siteName = celebrationMeta ? celebrationMeta.siteName : BRAND_CONFIG.brandName;

  if (document.title !== title) {
    document.title = title;
  }

  // Dynamic Favicon & Theme Color (restored to ShagunShri defaults outside celebration sites)
  setDocumentFaviconHref(celebrationMeta ? celebrationMeta.faviconHref : '/favicon.svg');
  setMetaTagContent(
    'meta[name="theme-color"]',
    'name',
    'theme-color',
    celebrationMeta ? celebrationMeta.themeColor : '#782F40'
  );

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const dynamicCanonical = origin ? `${origin}${path}` : path;

  let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', dynamicCanonical);

  const allowSearchIndexing =
    typeof import.meta !== 'undefined' &&
    import.meta.env?.VITE_ALLOW_SEARCH_INDEXING === 'true';

  const shouldNoIndex =
    !allowSearchIndexing ||
    tab === 'super-admin' ||
    tab === 'dashboard' ||
    tab === 'guest-rsvp' ||
    (isWeddingPage &&
      (Boolean(celebrationMeta?.shouldNoIndex) || !customOptions?.explicitPublicIndexing));

  const robotsPolicy = shouldNoIndex
    ? 'noindex, nofollow, noarchive, nosnippet'
    : 'index, follow';
  setMetaTagContent('meta[name="robots"]', 'name', 'robots', robotsPolicy);
  setMetaTagContent('meta[name="googlebot"]', 'name', 'googlebot', robotsPolicy);

  setMetaTagContent('meta[name="description"]', 'name', 'description', description);
  setMetaTagContent('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTagContent('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaTagContent('meta[property="og:site_name"]', 'property', 'og:site_name', siteName);
  setMetaTagContent('meta[property="og:url"]', 'property', 'og:url', dynamicCanonical);
  setMetaTagContent('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMetaTagContent('meta[name="twitter:description"]', 'name', 'twitter:description', description);

  if (celebrationMeta?.ogImage) {
    const resolvedOgImage =
      celebrationMeta.ogImage.startsWith('/') && origin
        ? `${origin}${celebrationMeta.ogImage}`
        : celebrationMeta.ogImage;
    setMetaTagContent('meta[property="og:image"]', 'property', 'og:image', resolvedOgImage);
    setMetaTagContent('meta[name="twitter:image"]', 'name', 'twitter:image', resolvedOgImage);
    setMetaTagContent('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  } else if (isWeddingPage) {
    removeMetaTag('meta[property="og:image"]');
    removeMetaTag('meta[name="twitter:image"]');
    setMetaTagContent('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary');
  }
}
