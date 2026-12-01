/**
 * ShagunShri Personalised Celebration Branding, Monogram & Privacy Metadata Engine
 *
 * - Deterministic single- & dual-honoree initials computation (e.g. "A & A", "VS")
 * - Theme-matched inline SVG monogram & favicon generation (5 styles across light & dark themes)
 * - Privacy-safe dynamic browser title, OG/Twitter tags & WhatsApp sharing preview resolution
 *   (strictly redacts names/venue/cover photo when `visibility === 'private'` or `hideVenue === true`)
 */
import type {
  HeaderIdentityMode,
  MonogramStyleId,
  PublicationStatusType,
  WebsiteIdentityConfig,
  WebsiteVisibilityType,
} from '../data/shagunlyData';
import type { CelebrationCategoryType } from '../data/membershipArchitecture';
import { getCelebrationProfile } from '../data/celebrationProfiles';

export interface HeaderIdentityModeOption {
  id: HeaderIdentityMode;
  label: string;
  shortLabel: string;
  description: string;
  requiresLogoEntitlement?: boolean;
}

export const HEADER_IDENTITY_MODES: ReadonlyArray<HeaderIdentityModeOption> = [
  {
    id: 'monogram',
    label: 'Personalised Monogram',
    shortLabel: 'Monogram',
    description: 'Bespoke theme-matched crest with honoree initials and subtle serif title.',
  },
  {
    id: 'initials',
    label: 'Honoree Initials',
    shortLabel: 'Initials',
    description: 'Minimal typographic initials badge (e.g. A & A) for modern celebrations.',
  },
  {
    id: 'celebration_name',
    label: 'Celebration Name',
    shortLabel: 'Title Only',
    description: 'Clean editorial display featuring the honoree or celebration name.',
  },
  {
    id: 'custom_logo',
    label: 'Custom Celebration Logo',
    shortLabel: 'Custom Logo',
    description: 'Upload your own custom family crest or monogram image (Maharaja+ / Remove Branding).',
    requiresLogoEntitlement: true,
  },
  {
    id: 'none',
    label: 'No Header Branding',
    shortLabel: 'Minimal / None',
    description: 'Pure content-first top bar showing only Share & Language controls.',
  },
];

export interface MonogramStyleMeta {
  id: MonogramStyleId;
  label: string;
  description: string;
  isCouture: boolean;
}

export const MONOGRAM_STYLES: ReadonlyArray<MonogramStyleMeta> = [
  {
    id: 'royal-crest',
    label: 'Royal Crest',
    description: 'Auspicious double-ring medallion with lotus diamond flourish.',
    isCouture: false,
  },
  {
    id: 'minimal-circle',
    label: 'Minimal Halo',
    description: 'Ultra-clean editorial circle monogram with hairline border.',
    isCouture: false,
  },
  {
    id: 'heritage-seal',
    label: 'Heritage Seal',
    description: 'Scalloped temple seal inspired by royal Indian invitations.',
    isCouture: true,
  },
  {
    id: 'floral-wreath',
    label: 'Botanical Wreath',
    description: 'Delicate botanical leaf ring enclosing centred monogram serif.',
    isCouture: true,
  },
  {
    id: 'geometric-diamond',
    label: 'Geometric Mandala',
    description: 'Architectural rotated diamond frame with gold corner facets.',
    isCouture: true,
  },
];

const VALID_HEADER_MODES = new Set<HeaderIdentityMode>([
  'none',
  'initials',
  'celebration_name',
  'monogram',
  'custom_logo',
]);

const VALID_MONOGRAM_STYLES = new Set<MonogramStyleId>([
  'minimal-circle',
  'royal-crest',
  'heritage-seal',
  'floral-wreath',
  'geometric-diamond',
]);

function sanitizeBrandingText(value: string | undefined | null, maxLen = 120): string {
  if (!value || typeof value !== 'string') return '';
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeBrandingUrl(url: string | undefined | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (
    !trimmed ||
    trimmed.startsWith('data:image') ||
    trimmed.toLowerCase().startsWith('javascript:')
  ) {
    return '';
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('/src/assets/')) {
    return trimmed.slice(0, 500);
  }
  return '';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hexContrastRatio(hexA: string, hexB: string): number {
  const parse = (hex: string): [number, number, number] => {
    const clean = (hex || '#000000').replace('#', '').trim();
    const norm =
      clean.length === 3
        ? clean
            .split('')
            .map((c) => c + c)
            .join('')
        : clean.padEnd(6, '0').slice(0, 6);
    const r = parseInt(norm.slice(0, 2), 16) / 255 || 0;
    const g = parseInt(norm.slice(2, 4), 16) / 255 || 0;
    const b = parseInt(norm.slice(4, 6), 16) / 255 || 0;
    const lin = (c: number) =>
      c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    return [lin(r), lin(g), lin(b)];
  };
  const lum = (rgb: [number, number, number]) =>
    0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const l1 = lum(parse(hexA));
  const l2 = lum(parse(hexB));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function extractFirstAlphanumericLetter(value: string | undefined): string {
  if (!value) return '';
  const cleaned = value.trim();
  const match = cleaned.match(/[A-Za-z0-9\u0900-\u097F]/);
  return match ? match[0].toUpperCase() : '';
}

/**
 * Generates clean celebration initials:
 * - Dual honoree ("Aarav", "Ananya") -> "A & A"
 * - Single honoree ("Vihaan Sharma") -> "VS" (or "VI" for single-word "Vihaan")
 * - Respects explicit customInitials if supplied.
 */
export function computeCelebrationInitials(
  partnerOne?: string,
  partnerTwo?: string,
  customInitials?: string,
  coupleNames?: string
): string {
  const custom = sanitizeBrandingText(customInitials, 14);
  if (custom) return custom;

  const p1 = sanitizeBrandingText(partnerOne, 80);
  const p2 = sanitizeBrandingText(partnerTwo, 80);

  if (p1 && p2) {
    const i1 = extractFirstAlphanumericLetter(p1);
    const i2 = extractFirstAlphanumericLetter(p2);
    if (i1 && i2) return `${i1} & ${i2}`;
  }

  const single = p1 || sanitizeBrandingText(coupleNames, 80);
  if (single) {
    if (single.includes('&')) {
      const parts = single.split('&').map((s) => s.trim()).filter(Boolean);
      if (parts.length >= 2) {
        const a = extractFirstAlphanumericLetter(parts[0]);
        const b = extractFirstAlphanumericLetter(parts[1]);
        if (a && b) return `${a} & ${b}`;
      }
    }
    const words = single.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      const a = extractFirstAlphanumericLetter(words[0]);
      const b = extractFirstAlphanumericLetter(words[1]);
      if (a && b) return `${a}${b}`;
    }
    const alnum = single.replace(/[^A-Za-z0-9\u0900-\u097F]/g, '').toUpperCase();
    if (alnum.length >= 2) return alnum.slice(0, 2);
    if (alnum.length === 1) return alnum;
  }

  return 'SS';
}

export function normalizeWebsiteIdentityConfig(
  identity?: Partial<WebsiteIdentityConfig> | null
): WebsiteIdentityConfig {
  const mode =
    identity?.headerMode && VALID_HEADER_MODES.has(identity.headerMode)
      ? identity.headerMode
      : 'monogram';
  const monogramStyle =
    identity?.monogramStyle && VALID_MONOGRAM_STYLES.has(identity.monogramStyle)
      ? identity.monogramStyle
      : 'royal-crest';

  return {
    headerMode: mode,
    customInitials: sanitizeBrandingText(identity?.customInitials, 14),
    monogramStyle,
    customLogoUrl: sanitizeBrandingUrl(identity?.customLogoUrl),
    showShareButton: identity?.showShareButton ?? true,
    browserTitle: sanitizeBrandingText(identity?.browserTitle, 110),
    browserDescription: sanitizeBrandingText(identity?.browserDescription, 220),
  };
}

export function resolveEffectiveHeaderIdentityMode(params: {
  identity: WebsiteIdentityConfig;
  canUseCustomHeaderLogo: boolean;
}): HeaderIdentityMode {
  const { identity, canUseCustomHeaderLogo } = params;
  if (identity.headerMode === 'custom_logo') {
    if (canUseCustomHeaderLogo && identity.customLogoUrl) {
      return 'custom_logo';
    }
    return 'monogram';
  }
  return identity.headerMode;
}

export function resolveEffectiveMonogramStyle(params: {
  style?: MonogramStyleId;
  canUseCoutureMonogramStyles: boolean;
}): MonogramStyleId {
  const raw = params.style && VALID_MONOGRAM_STYLES.has(params.style) ? params.style : 'royal-crest';
  const meta = MONOGRAM_STYLES.find((m) => m.id === raw);
  if (meta?.isCouture && !params.canUseCoutureMonogramStyles) {
    return 'royal-crest';
  }
  return raw;
}

/**
 * Generates crisp inline SVG markup for celebration monograms and browser favicons.
 * Adapts stroke/text/fill contrast across both light & dark celebration themes.
 */
export function buildMonogramSvgMarkup(options: {
  initials: string;
  style?: MonogramStyleId;
  primaryColor?: string;
  accentColor?: string;
  surfaceBg?: string;
  isDarkTheme?: boolean;
  size?: number;
  privacyRedacted?: boolean;
}): string {
  const size = options.size ?? 64;
  const style = options.style && VALID_MONOGRAM_STYLES.has(options.style)
    ? options.style
    : 'royal-crest';
  const primary = sanitizeBrandingText(options.primaryColor, 20) || '#782F40';
  const accent = sanitizeBrandingText(options.accentColor, 20) || '#B89A5E';
  const bg = sanitizeBrandingText(options.surfaceBg, 20) || (options.isDarkTheme ? '#0F1A36' : '#FAF7F2');

  const inkOnBg =
    hexContrastRatio(bg, primary) >= 3.2
      ? primary
      : hexContrastRatio(bg, accent) >= 3.2
      ? accent
      : options.isDarkTheme
      ? '#FAF7F2'
      : '#1C1412';

  const ringStroke =
    hexContrastRatio(bg, accent) >= 2.2 ? accent : inkOnBg;

  const cleanInitials = sanitizeBrandingText(options.initials, 12) || 'SS';
  const compactText = cleanInitials.replace(/\s+/g, '');
  const fontSize =
    compactText.length >= 4 ? 17 : compactText.length === 3 ? 19 : 23;
  const escapedText = escapeXml(cleanInitials);

  let decorativeFrame = '';

  if (options.privacyRedacted) {
    decorativeFrame = `
      <circle cx="32" cy="32" r="28" fill="${escapeXml(bg)}" stroke="${escapeXml(ringStroke)}" stroke-width="2.2"/>
      <circle cx="32" cy="32" r="23" fill="none" stroke="${escapeXml(inkOnBg)}" stroke-width="1" stroke-opacity="0.4"/>
      <path d="M32 16L36 28L48 32L36 36L32 48L28 36L16 32L28 28Z" fill="${escapeXml(ringStroke)}" fill-opacity="0.88"/>
    `;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Private Celebration">${decorativeFrame}</svg>`;
  }

  switch (style) {
    case 'minimal-circle':
      decorativeFrame = `
        <circle cx="32" cy="32" r="29" fill="${escapeXml(bg)}" stroke="${escapeXml(inkOnBg)}" stroke-width="1.75"/>
        <circle cx="32" cy="32" r="25" fill="none" stroke="${escapeXml(ringStroke)}" stroke-width="0.9" stroke-opacity="0.55"/>
      `;
      break;
    case 'heritage-seal':
      decorativeFrame = `
        <circle cx="32" cy="32" r="29" fill="${escapeXml(bg)}" stroke="${escapeXml(ringStroke)}" stroke-width="2"/>
        <circle cx="32" cy="32" r="24.5" fill="none" stroke="${escapeXml(inkOnBg)}" stroke-width="1.2" stroke-dasharray="3 2.5"/>
        <path d="M32 4L34.5 8.5L29.5 8.5Z M32 60L34.5 55.5L29.5 55.5Z" fill="${escapeXml(ringStroke)}"/>
      `;
      break;
    case 'floral-wreath':
      decorativeFrame = `
        <circle cx="32" cy="32" r="29" fill="${escapeXml(bg)}" stroke="${escapeXml(ringStroke)}" stroke-width="1.5"/>
        <path d="M12 32C12 19 20 10 32 10C44 10 52 19 52 32C52 45 44 54 32 54" fill="none" stroke="${escapeXml(inkOnBg)}" stroke-width="1.3" stroke-opacity="0.45"/>
        <circle cx="14" cy="24" r="2.1" fill="${escapeXml(ringStroke)}"/>
        <circle cx="50" cy="24" r="2.1" fill="${escapeXml(ringStroke)}"/>
        <circle cx="14" cy="40" r="2.1" fill="${escapeXml(ringStroke)}"/>
        <circle cx="50" cy="40" r="2.1" fill="${escapeXml(ringStroke)}"/>
        <path d="M32 6L35 10L32 14L29 10Z" fill="${escapeXml(ringStroke)}"/>
      `;
      break;
    case 'geometric-diamond':
      decorativeFrame = `
        <rect x="7" y="7" width="50" height="50" rx="14" fill="${escapeXml(bg)}" stroke="${escapeXml(ringStroke)}" stroke-width="1.8"/>
        <polygon points="32,6 58,32 32,58 6,32" fill="none" stroke="${escapeXml(inkOnBg)}" stroke-width="1.2" stroke-opacity="0.55"/>
        <circle cx="32" cy="8" r="1.8" fill="${escapeXml(ringStroke)}"/>
        <circle cx="32" cy="56" r="1.8" fill="${escapeXml(ringStroke)}"/>
      `;
      break;
    case 'royal-crest':
    default:
      decorativeFrame = `
        <circle cx="32" cy="32" r="29" fill="${escapeXml(bg)}" stroke="${escapeXml(ringStroke)}" stroke-width="2.2"/>
        <circle cx="32" cy="32" r="24.5" fill="none" stroke="${escapeXml(inkOnBg)}" stroke-width="1" stroke-opacity="0.4"/>
        <path d="M32 3.5L35 7.5L32 11.5L29 7.5Z" fill="${escapeXml(ringStroke)}"/>
        <path d="M32 52.5L35 56.5L32 60.5L29 56.5Z" fill="${escapeXml(ringStroke)}"/>
      `;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${escapedText} Monogram">${decorativeFrame}<text x="32" y="34.5" text-anchor="middle" dominant-baseline="middle" fill="${escapeXml(inkOnBg)}" font-family="'Cormorant Garamond', Georgia, 'Times New Roman', serif" font-weight="700" font-size="${fontSize}" letter-spacing="0.4">${escapedText}</text></svg>`;
}

export function buildMonogramFaviconDataUrl(options: {
  initials: string;
  style?: MonogramStyleId;
  primaryColor?: string;
  accentColor?: string;
  surfaceBg?: string;
  isDarkTheme?: boolean;
  privacyRedacted?: boolean;
}): string {
  const svg = buildMonogramSvgMarkup({ ...options, size: 64 });
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export interface CelebrationBrowserMetadataResult {
  title: string;
  description: string;
  siteName: string;
  ogImage?: string;
  faviconHref: string;
  themeColor: string;
  shouldNoIndex: boolean;
  privacyRedacted: boolean;
  initials: string;
  whatsappPreview: {
    domainLine: string;
    title: string;
    description: string;
    imageUrl?: string;
    isRedacted: boolean;
  };
}

export interface ResolveCelebrationMetadataInput {
  coupleNames?: string;
  partnerOne?: string;
  partnerTwo?: string;
  celebrationCategory?: CelebrationCategoryType | string;
  celebrationTitle?: string;
  weddingDate?: string;
  city?: string;
  venue?: string;
  welcomeNote?: string;
  heroImage?: string;
  slug?: string;
  routePrefix?: 'w' | 'c';
  visibility?: WebsiteVisibilityType;
  publicationStatus?: PublicationStatusType;
  hideVenue?: boolean;
  themePrimaryColor?: string;
  themeAccentColor?: string;
  themeSurfaceBg?: string;
  isDarkTheme?: boolean;
  websiteIdentity?: Partial<WebsiteIdentityConfig> | null;
  canUseCustomHeaderLogo?: boolean;
  canUseCoutureMonogramStyles?: boolean;
}

/**
 * Resolves privacy-safe, standalone browser tab titles, favicons, OG tags,
 * and WhatsApp link preview cards for public celebration routes.
 */
export function resolveCelebrationBrowserMetadata(
  input: ResolveCelebrationMetadataInput
): CelebrationBrowserMetadataResult {
  const visibility: WebsiteVisibilityType = input.visibility || 'public';
  const isPrivate = visibility === 'private';
  const isUnlisted = visibility === 'unlisted';
  const prefix = input.routePrefix || 'w';
  const cleanSlug = sanitizeBrandingText(input.slug, 64) || 'celebration';

  const identity = normalizeWebsiteIdentityConfig(input.websiteIdentity);
  const initials = computeCelebrationInitials(
    input.partnerOne,
    input.partnerTwo,
    identity.customInitials,
    input.coupleNames
  );
  const effectiveStyle = resolveEffectiveMonogramStyle({
    style: identity.monogramStyle,
    canUseCoutureMonogramStyles: Boolean(input.canUseCoutureMonogramStyles),
  });

  const primaryColor = input.themePrimaryColor || '#782F40';
  const accentColor = input.themeAccentColor || '#B89A5E';
  const surfaceBg = input.themeSurfaceBg || '#FAF7F2';

  const customLogoEligible =
    Boolean(input.canUseCustomHeaderLogo) &&
    identity.headerMode === 'custom_logo' &&
    Boolean(identity.customLogoUrl);

  const monogramFavicon = buildMonogramFaviconDataUrl({
    initials,
    style: effectiveStyle,
    primaryColor,
    accentColor,
    surfaceBg,
    isDarkTheme: input.isDarkTheme,
    privacyRedacted: isPrivate,
  });

  if (isPrivate) {
    const privateTitle = 'Private Celebration Invitation';
    const privateDesc =
      'This celebration website is private and visible only to authorised guests.';
    return {
      title: privateTitle,
      description: privateDesc,
      siteName: privateTitle,
      ogImage: undefined,
      faviconHref: monogramFavicon,
      themeColor: primaryColor,
      shouldNoIndex: true,
      privacyRedacted: true,
      initials,
      whatsappPreview: {
        domainLine: `/${prefix}/${cleanSlug}`,
        title: privateTitle,
        description:
          'Protected invitation link. Open website to unlock or verify access.',
        imageUrl: undefined,
        isRedacted: true,
      },
    };
  }

  const profile = getCelebrationProfile(input.celebrationCategory);
  const coupleDisplay = sanitizeBrandingText(input.coupleNames, 120) || 'Our Celebration';
  const occasionPhrase =
    sanitizeBrandingText(input.celebrationTitle, 90) ||
    (profile.slug === 'wedding'
      ? 'Our Wedding Celebration'
      : `${profile.title} Celebration`);

  const defaultTitle = `${coupleDisplay} — ${occasionPhrase}`;
  const title = identity.browserTitle || defaultTitle;

  // Build description without leaking venue when `hideVenue` is active
  const locationChunk = input.hideVenue
    ? sanitizeBrandingText(input.city, 80)
    : [sanitizeBrandingText(input.venue, 100), sanitizeBrandingText(input.city, 80)]
        .filter(Boolean)
        .join(', ');
  const dateChunk = sanitizeBrandingText(input.weddingDate, 60);

  let rawWelcome = sanitizeBrandingText(input.welcomeNote, 200);
  if (input.hideVenue && input.venue) {
    const venueEscaped = input.venue.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (venueEscaped) {
      rawWelcome = rawWelcome.replace(new RegExp(venueEscaped, 'gi'), '').trim();
    }
  }

  const defaultDescriptionParts = [
    rawWelcome || `Join us in celebrating ${coupleDisplay}.`,
    [dateChunk, locationChunk].filter(Boolean).join(' · '),
  ].filter(Boolean);

  const description = (
    identity.browserDescription || defaultDescriptionParts.join(' — ')
  ).slice(0, 220);

  const safeHero = sanitizeBrandingUrl(input.heroImage);
  const faviconHref = customLogoEligible && identity.customLogoUrl
    ? identity.customLogoUrl
    : monogramFavicon;

  return {
    title,
    description,
    siteName: coupleDisplay,
    ogImage: safeHero || undefined,
    faviconHref,
    themeColor: primaryColor,
    shouldNoIndex: isUnlisted || input.publicationStatus !== 'published',
    privacyRedacted: false,
    initials,
    whatsappPreview: {
      domainLine: `/${prefix}/${cleanSlug}`,
      title,
      description,
      imageUrl: safeHero || undefined,
      isRedacted: false,
    },
  };
}
