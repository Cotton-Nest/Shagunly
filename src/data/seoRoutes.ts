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
    title: 'Shagunly — Turn Wedding Gifts Into Dreams',
    description:
      'Celebrate your new beginning with meaningful gifts. Create your personalised Indian wedding website and dream wishlist with Shagunly.',
  },
  'how-it-works': {
    tab: 'how-it-works',
    path: '/how-it-works',
    title: 'How Shagunly Works — Personalized Wedding Wishlists & Gifting',
    description:
      'Discover how couples create personalised wedding websites and dream wishlists on Shagunly, and how guests contribute with transparent 3% service fee clarity.',
  },
  themes: {
    tab: 'themes',
    path: '/themes',
    title: 'Luxury Indian Wedding Website Themes | Shagunly',
    description:
      'Explore curated luxury Indian wedding website themes crafted in Royal Heritage, Modern Minimal, Floral Romance, Elegant Sage, and Champagne Luxury styles.',
  },
  demo: {
    tab: 'demo',
    path: '/w/aarav-ananya',
    title: 'Aarav & Ananya Wedding Celebration — Live Shagunly Website',
    description:
      'Experience Aarav & Ananya’s interactive demonstration wedding website, itinerary, photo gallery, guestbook, and dream wishlist with simulated shagun contributions.',
  },
  faqs: {
    tab: 'faqs',
    path: '/faqs',
    title: 'Frequently Asked Questions & Service Fee Transparency | Shagunly',
    description:
      'Answers to common questions for Indian couples and wedding guests about Shagunly wishlists, privacy, blessings, and transparent 3% guest service fees.',
  },
  login: {
    tab: 'login',
    path: '/login',
    title: 'Couple & Super Admin Authentication | Shagunly SaaS',
    description:
      'Sign in with Firebase Authentication or switch between independent couple accounts and the authorized Super Admin test account on Shagunly.',
  },
  create: {
    tab: 'create',
    path: '/create',
    title: '10-Step Wedding Onboarding Wizard — Create Your Page | Shagunly',
    description:
      'Build your personalised Indian wedding website (/w/your-names) and dream wishlist on Shagunly for free with our guided 10-step onboarding wizard.',
  },
  dashboard: {
    tab: 'dashboard',
    path: '/dashboard',
    title: 'Couple SaaS Dashboard — Manage Your Wedding Website | Shagunly',
    description:
      'Manage your personalised wedding website, dream wishlist goals, 5 luxury themes, photo gallery, contributions ledger, QR code sharing, and privacy settings.',
  },
  'wedding-page': {
    tab: 'wedding-page',
    path: '/w/aarav-ananya',
    title: 'Personalised Wedding Celebration | Shagunly',
    description:
      'Celebrate our wedding and explore our story, ceremony schedule, photo gallery, guestbook, and dream wishlist on Shagunly.',
  },
  'super-admin': {
    tab: 'super-admin',
    path: '/super-admin',
    title: 'Shagunly Super Admin — Platform Governance & Commission Control',
    description:
      'Dedicated Shagunly Super Admin dashboard for multi-tenant governance, 3% commission management, revenue reporting, KYC monitoring, and audit logs.',
  },
};

export function getRoutePath(tab: AppRouteTab, slug?: string): string {
  if ((tab === 'wedding-page' || tab === 'demo') && slug) {
    return `/w/${slug}`;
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
      ? `${customOptions.coupleNames} — Wedding Celebration & Dream Wishlist | Shagunly`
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

  // Step 3 Section 21: Set individual wedding websites (/w/:slug), /dashboard, and /super-admin
  // to noindex by default unless public indexing is explicitly enabled. Keep Shagunly marketing pages indexable.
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
