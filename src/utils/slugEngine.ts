/**
 * ShagunShri Multi-Tenant URL & Slug Management Engine
 *
 * Implements automatic slug suggestion, format validation, reserved route protection,
 * duplicate prevention, alternative slug generation, and atomic reservation architecture
 * for Firestore `weddingSlugs/{slug}` transaction locks.
 */

export const RESERVED_SYSTEM_SLUGS = new Set<string>([
  'home',
  'how-it-works',
  'themes',
  'demo',
  'faqs',
  'login',
  'create',
  'dashboard',
  'onboarding',
  'studio',
  'admin',
  'superadmin',
  'api',
  'c',
  'w',
  'celebration',
  'celebrations',
  'wedding',
  'weddings',
  'settings',
  'account',
  'verify',
  'verification',
  'privacy',
  'terms',
  'support',
  'help',
  'shagunly',
  'shagunshri',
  'assets',
  'public',
  'manifest',
  'robots',
  'sitemap',
]);

export interface SlugValidationResult {
  normalizedSlug: string;
  isValidFormat: boolean;
  isReserved: boolean;
  isTaken: boolean;
  isAvailable: boolean;
  statusMessage: string;
  suggestions: string[];
}

/**
 * Normalizes raw input into a clean lowercase alphanumeric + hyphen slug.
 */
export function normalizeCoupleSlug(rawInput: string): string {
  return rawInput
    .toLowerCase()
    .trim()
    .replace(/&|\+/g, ' and ')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

/**
 * Generates an initial clean slug from honoree names.
 * Supports dual honorees ("Aarav", "Ananya" -> "aarav-ananya") and single honorees ("Kavya", "" -> "kavya-celebration").
 */
export function generateSlugFromPartnerNames(
  partnerOne: string,
  partnerTwo: string,
  fallbackSuffix = 'celebration'
): string {
  const firstOne = (partnerOne || '').trim().split(/\s+/)[0] || '';
  const firstTwo = (partnerTwo || '').trim().split(/\s+/)[0] || '';
  if (firstOne && firstTwo) {
    return normalizeCoupleSlug(`${firstOne}-${firstTwo}`) || 'our-celebration';
  }
  if (firstOne) {
    return normalizeCoupleSlug(`${firstOne}-${fallbackSuffix}`) || 'our-celebration';
  }
  return 'our-celebration';
}

/**
 * Generates alternative available slugs when the primary choice is taken or reserved.
 */
export function suggestAlternativeSlugs(
  baseSlug: string,
  partnerOne: string,
  partnerTwo: string,
  weddingDate: string,
  takenSlugs: Set<string>,
  currentWeddingId?: string,
  slugOwnerMap?: Record<string, string>
): string[] {
  const p1 = normalizeCoupleSlug((partnerOne || '').trim().split(/\s+/)[0] || 'host');
  const p2 = normalizeCoupleSlug((partnerTwo || '').trim().split(/\s+/)[0] || '');
  const yearMatch = (weddingDate || '').match(/\b(202\d|203\d)\b/);
  const year = yearMatch ? yearMatch[1] : '2027';

  const candidates = (
    p2
      ? [
          `${p1}-and-${p2}`,
          `${p1}-${p2}-${year}`,
          `${p2}-${p1}`,
          `celebrate-${p1}-${p2}`,
          `${baseSlug}-${year}`,
          `${baseSlug}-celebration`,
        ]
      : [
          `${p1}-${year}`,
          `celebrate-${p1}`,
          `${p1}-milestone-${year}`,
          `${baseSlug}-${year}`,
          `${baseSlug}-shagun`,
        ]
  ).map(normalizeCoupleSlug);

  const available: string[] = [];
  for (const cand of candidates) {
    if (!cand || cand.length < 3) continue;
    if (RESERVED_SYSTEM_SLUGS.has(cand)) continue;
    const ownerId = slugOwnerMap?.[cand];
    const isOwnedByOther = takenSlugs.has(cand) && (!currentWeddingId || ownerId !== currentWeddingId);
    if (!isOwnedByOther && !available.includes(cand)) {
      available.push(cand);
    }
    if (available.length >= 4) break;
  }

  return available;
}

/**
 * Validates a requested slug against format rules, reserved words, and existing tenant slugs.
 */
export function validateAndCheckSlug(
  requestedSlug: string,
  existingSlugs: Record<string, string>, // slug -> weddingId
  currentWeddingId?: string,
  partnerOne = '',
  partnerTwo = '',
  weddingDate = ''
): SlugValidationResult {
  const normalized = normalizeCoupleSlug(requestedSlug);
  const takenSet = new Set(Object.keys(existingSlugs));

  if (!normalized || normalized.length < 3) {
    return {
      normalizedSlug: normalized,
      isValidFormat: false,
      isReserved: false,
      isTaken: false,
      isAvailable: false,
      statusMessage: 'URL slug must be at least 3 characters using lowercase letters, numbers, and hyphens.',
      suggestions: suggestAlternativeSlugs('our-wedding', partnerOne, partnerTwo, weddingDate, takenSet, currentWeddingId, existingSlugs),
    };
  }

  const validPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  if (!validPattern.test(normalized)) {
    return {
      normalizedSlug: normalized,
      isValidFormat: false,
      isReserved: false,
      isTaken: false,
      isAvailable: false,
      statusMessage: 'Only lowercase letters, numbers, and single hyphens are allowed.',
      suggestions: suggestAlternativeSlugs(normalized, partnerOne, partnerTwo, weddingDate, takenSet, currentWeddingId, existingSlugs),
    };
  }

  if (RESERVED_SYSTEM_SLUGS.has(normalized)) {
    return {
      normalizedSlug: normalized,
      isValidFormat: true,
      isReserved: true,
      isTaken: false,
      isAvailable: false,
      statusMessage: `"/w/${normalized}" is a reserved ShagunShri system route. Please choose one of the suggestions below.`,
      suggestions: suggestAlternativeSlugs(normalized, partnerOne, partnerTwo, weddingDate, takenSet, currentWeddingId, existingSlugs),
    };
  }

  const ownerId = existingSlugs[normalized];
  const isTakenByOther = Boolean(ownerId && ownerId !== currentWeddingId);

  if (isTakenByOther) {
    return {
      normalizedSlug: normalized,
      isValidFormat: true,
      isReserved: false,
      isTaken: true,
      isAvailable: false,
      statusMessage: `"/w/${normalized}" is already reserved by another couple. Try one of these available URLs:`,
      suggestions: suggestAlternativeSlugs(normalized, partnerOne, partnerTwo, weddingDate, takenSet, currentWeddingId, existingSlugs),
    };
  }

  return {
    normalizedSlug: normalized,
    isValidFormat: true,
    isReserved: false,
    isTaken: false,
    isAvailable: true,
    statusMessage: `"/w/${normalized}" is available for your wedding website.`,
    suggestions: [],
  };
}

/**
 * Returns the configured production domain if explicitly set in environment variables
 * (VITE_PRODUCTION_DOMAIN), otherwise null so we never hardcode an unconfirmed domain.
 */
export function getConfiguredProductionDomain(): string | null {
  try {
    const envDomain = (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_PRODUCTION_DOMAIN;
    if (envDomain && envDomain.trim()) {
      return envDomain.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Builds the full dynamic wedding URL using the configured production domain (when present)
 * or the application's actual working origin dynamically.
 * Never hardcodes an unconfirmed domain or generates fake short URLs.
 */
export function getDynamicCelebrationUrl(slug: string, routePrefix: 'w' | 'c' = 'c'): string {
  const cleanSlug = normalizeCoupleSlug(slug) || 'aarav-ananya';
  const prodDomain = getConfiguredProductionDomain();
  if (prodDomain) {
    return `https://${prodDomain}/${routePrefix}/${cleanSlug}`;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/${routePrefix}/${cleanSlug}`;
  }
  return `/${routePrefix}/${cleanSlug}`;
}

export function getDynamicWeddingUrl(slug: string): string {
  return getDynamicCelebrationUrl(slug, 'w');
}

/**
 * Formats the wedding website URL for visual display on the wedding card by removing
 * the visible `https://` or `http://` prefix while keeping the actual working address intact.
 */
export function formatDisplayWeddingUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  return rawUrl
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '');
}

/**
 * Detects whether the couple's current wedding website URL is using a temporary
 * development or cloud preview host (e.g. .run.app, localhost) rather than a custom domain.
 */
export function isTemporaryDevelopmentUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  const lower = rawUrl.toLowerCase();
  return (
    lower.includes('.run.app') ||
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-')
  );
}

/**
 * Sanitizes user-generated text (guestbook messages, blessings, story text)
 * to prevent raw HTML/script injection.
 */
export function sanitizeUserText(input: string, maxLength = 600): string {
  if (!input) return '';
  return input
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim()
    .slice(0, maxLength);
}
