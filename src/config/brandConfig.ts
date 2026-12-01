/**
 * Centralised Brand Configuration — ShagunShri
 *
 * Single source of truth for brand identity, tagline, logo variants,
 * color palette, typography rules, and default SEO metadata.
 */

export const BRAND_CONFIG = {
  name: 'ShagunShri',
  brandName: 'ShagunShri',
  tagline: 'Shagun se sapno tak...',
  officialTagline: 'Shagun se sapno tak...',
  primaryPositioning: 'Self-Service Celebration Website Creation & Visual Design Platform',
  marketingHeadline: 'Every Celebration Deserves Its Own Website.',
  coreMarketingMessage: 'Free to Design. Pay to Publish. · 0% ShagunShri Gift Commission',
  businessPhilosophy: 'Design Your Celebration. Tell Your Story. Share Your Happiness.',
  heroSupportingDescription:
    'Create a beautiful, personalised celebration website with stunning templates and effortless visual editing. Share your story, invite your guests and celebrate your way.',
  defaultServiceFeePercent: 0,
  defaultServiceFeeBps: 0,
  logos: {
    transparent: '/logo-shagunshri-transparent.svg',
    light: '/logo-shagunshri-light.svg',
    dark: '/logo-shagunshri-dark.svg',
    favicon: '/favicon.svg',
    appIcon: '/icon.svg',
    appleTouchIcon: '/apple-touch-icon.png',
  },
  colors: {
    royalMaroon: '#782F40',
    darkMaroon: '#6D1F34',
    mutedGold: '#B89A5E',
    taglineGold: '#9C6A2C',
    warmBronzeGold: '#A8742A',
    ivory: '#FAF7F2',
    champagne: '#E4D5C3',
    charcoal: '#262626',
  },
  typography: {
    brandName: {
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontWeight: 600,
      style: 'normal',
    },
    tagline: {
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontWeight: 600,
      style: 'italic',
    },
    headings: {
      fontFamily: "'Cormorant Garamond', Georgia, serif",
    },
    body: {
      fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    },
  },
  seo: {
    defaultTitle: 'ShagunShri — Shagun se sapno tak... | Wedding Gift Registry India',
    defaultDescription:
      'Create your personalised wedding website with ShagunShri. Let your loved ones contribute meaningful wedding gifts towards your dreams and new beginnings.',
  },
  contact: {
    supportEmail: 'concierge@shagunshri.in',
    grievanceEmail: 'compliance@shagunshri.in',
  },
} as const;

export default BRAND_CONFIG;
