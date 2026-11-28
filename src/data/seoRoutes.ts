import { BRAND_CONFIG } from '../config/brandConfig';

export type AppRouteTab =
  | 'home'
  | 'how-it-works'
  | 'themes'
  | 'demo'
  | 'faqs'
  | 'login'
  | 'create'
  | 'dashboard'
  | 'wedding-page'
  | 'wedding-card-view'
  | 'super-admin';

export type PublicRouteSlug =
  | 'home'
  | 'how-it-works'
  | 'themes'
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
    title: BRAND_CONFIG.seo.defaultTitle,
    description: BRAND_CONFIG.seo.defaultDescription,
  },
  'how-it-works': {
    tab: 'how-it-works',
    path: '/how-it-works',
    title: `How ${BRAND_CONFIG.brandName} Works — ${BRAND_CONFIG.officialTagline}`,
    description:
      'Discover how couples create personalised wedding websites and dream wishlists on ShagunShri, and how guests contribute with transparent 3% service fee clarity.',
  },
  themes: {
    tab: 'themes',
    path: '/themes',
    title: `Luxury Indian Wedding Website Themes | ${BRAND_CONFIG.brandName}`,
    description:
      'Explore curated luxury Indian wedding website themes on ShagunShri crafted in Royal Heritage, Modern Minimal, Floral Romance, Elegant Sage, and Champagne Luxury styles.',
  },
  demo: {
    tab: 'demo',
    path: '/w/aarav-ananya',
    title: `Aarav & Ananya Wedding Celebration — Live ${BRAND_CONFIG.brandName} Website`,
    description:
      'Experience Aarav & Ananya’s interactive demonstration wedding website, itinerary, photo gallery, guestbook, and dream wishlist on ShagunShri.',
  },
  faqs: {
    tab: 'faqs',
    path: '/faqs',
    title: `Frequently Asked Questions & Service Fee Transparency | ${BRAND_CONFIG.brandName}`,
    description:
      'Answers to common questions for Indian couples and wedding guests about ShagunShri wishlists, privacy, blessings, and transparent 3% guest service fees.',
  },
  login: {
    tab: 'login',
    path: '/login',
    title: `Couple & Super Admin Authentication | ${BRAND_CONFIG.brandName}`,
    description:
      'Sign in with Firebase Authentication or switch between independent couple accounts and the authorized Super Admin test account on ShagunShri.',
  },
  create: {
    tab: 'create',
    path: '/create',
    title: `10-Step Wedding Onboarding Wizard — Create Your Page | ${BRAND_CONFIG.brandName}`,
    description:
      'Build your personalised Indian wedding website (/w/your-names) and dream wishlist on ShagunShri for free with our guided 10-step onboarding wizard.',
  },
  dashboard: {
    tab: 'dashboard',
    path: '/dashboard',
    title: `Couple Dashboard & Wedding Card Studio | ${BRAND_CONFIG.brandName}`,
    description:
      'Manage your personalised ShagunShri wedding website, Digital Wedding Card Studio, dream wishlist goals, 5 luxury themes, photo gallery, contributions ledger, and QR code sharing.',
  },
  'wedding-page': {
    tab: 'wedding-page',
    path: '/w/aarav-ananya',
    title: `Personalised Wedding Celebration | ${BRAND_CONFIG.brandName}`,
    description:
      'Celebrate our wedding and explore our story, ceremony schedule, photo gallery, guestbook, and dream wishlist on ShagunShri.',
  },
  'wedding-card-view': {
    tab: 'wedding-card-view',
    path: '/card/aarav-ananya-main-wedding',
    title: `Digital Wedding Invitation — ${BRAND_CONFIG.brandName}`,
    description:
      'View our personalised digital wedding invitation card and explore our wedding wishlist on ShagunShri — Shagun se sapno tak...',
  },
  'super-admin': {
    tab: 'super-admin',
    path: '/super-admin',
    title: `${BRAND_CONFIG.brandName} Super Admin — Platform Governance & Commission Control`,
    description:
      'Dedicated ShagunShri Super Admin dashboard for multi-tenant governance, 3% commission management, wedding card template management, revenue reporting, and audit logs.',
  },
};

export function getRoutePath(tab: AppRouteTab, slug?: string): string {
  if ((tab === 'wedding-page' || tab === 'demo') && slug) {
    return `/w/${slug}`;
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

export function applyDocumentSeoMetadata(
  tab: AppRouteTab,
  customOptions?: {
    coupleNames?: string;
    slug?: string;
    welcomeNote?: string;
    visibility?: 'public' | 'unlisted' | 'private';
    explicitPublicIndexing?: boolean;
  }
): void {
  if (typeof document === 'undefined') return;
  const baseMeta = getRouteSeoMetadata(tab);

  const isWeddingPage = tab === 'wedding-page' || tab === 'demo';
  const title =
    isWeddingPage && customOptions?.coupleNames
      ? `${customOptions.coupleNames} — Wedding Celebration & Dream Wishlist | ${BRAND_CONFIG.brandName}`
      : baseMeta.title;
  const description =
    isWeddingPage && customOptions?.welcomeNote
      ? customOptions.welcomeNote
      : baseMeta.description;
  const path =
    isWeddingPage && customOptions?.slug ? `/w/${customOptions.slug}` : baseMeta.path;

  if (document.title !== title) {
    document.title = title;
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const dynamicCanonical = origin ? `${origin}${path}` : path;

  let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', dynamicCanonical);

  const shouldNoIndex =
    tab === 'super-admin' ||
    tab === 'dashboard' ||
    (isWeddingPage && !customOptions?.explicitPublicIndexing);

  const robotsPolicy = shouldNoIndex ? 'noindex, nofollow' : 'index, follow';
  setMetaTagContent('meta[name="robots"]', 'name', 'robots', robotsPolicy);

  setMetaTagContent('meta[name="description"]', 'name', 'description', description);
  setMetaTagContent('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTagContent('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaTagContent('meta[property="og:url"]', 'property', 'og:url', dynamicCanonical);
  setMetaTagContent('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMetaTagContent('meta[name="twitter:description"]', 'name', 'twitter:description', description);
}
