/**
 * Shagunly / ShagunShri V2.0 — Phase 5: Guest Experience & Engagement Engine
 *
 * Pure, deterministic business logic for:
 * 1. Digital Guestbook & Celebration Memories Book Sanitization & Moderation
 * 2. Child-Celebration Default Safety Detection
 * 3. Timezone-Aware Celebration Countdown & Lifecycle State ('upcoming' | 'celebration_day' | 'post_celebration')
 * 4. Customizable Guest Reminder Templates (5 canonical categories, manual WhatsApp & copyable text)
 * 5. Multilingual Dictionary Architecture (English & Hindi active; extensible for additional Indian languages)
 * 6. Privacy-Conscious Host Engagement Analytics (strictly separating Verified Records, Simulated Demo, and Estimated Aggregates)
 */

import type {
  DemoWeddingData,
  GuestbookItem,
  WebsiteMemoryItem,
} from '../data/shagunlyData';
import {
  type CelebrationCategorySlug,
  type ManagedCelebrationGuest,
  getGuestInvitedAttendees,
  normalizeGuestRecord,
  normalizeGuestRsvpForDisplay,
} from '../data/membershipArchitecture';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { computeGuestRsvpAnalytics, buildGuestSpecificRsvpUrl } from './phase3QuotaEngine';

// ============================================================================
// 1. MULTILINGUAL SUPPORT ARCHITECTURE (ENGLISH & HINDI + EXTENSIBLE REGISTRY)
// ============================================================================

export type SupportedLanguageCode = 'en' | 'hi';

export interface PlatformLanguageConfigItem {
  code: string;
  nameEnglish: string;
  nameNative: string;
  isEnabled: boolean;
  isDefault: boolean;
  availabilityStatus: 'active' | 'roadmap_preview';
}

export const DEFAULT_PLATFORM_LANGUAGES: PlatformLanguageConfigItem[] = [
  {
    code: 'en',
    nameEnglish: 'English',
    nameNative: 'English',
    isEnabled: true,
    isDefault: true,
    availabilityStatus: 'active',
  },
  {
    code: 'hi',
    nameEnglish: 'Hindi',
    nameNative: 'हिंदी',
    isEnabled: true,
    isDefault: false,
    availabilityStatus: 'active',
  },
  {
    code: 'mr',
    nameEnglish: 'Marathi',
    nameNative: 'मराठी',
    isEnabled: false,
    isDefault: false,
    availabilityStatus: 'roadmap_preview',
  },
  {
    code: 'gu',
    nameEnglish: 'Gujarati',
    nameNative: 'गुजराती',
    isEnabled: false,
    isDefault: false,
    availabilityStatus: 'roadmap_preview',
  },
  {
    code: 'ta',
    nameEnglish: 'Tamil',
    nameNative: 'தமிழ்',
    isEnabled: false,
    isDefault: false,
    availabilityStatus: 'roadmap_preview',
  },
  {
    code: 'te',
    nameEnglish: 'Telugu',
    nameNative: 'తెలుగు',
    isEnabled: false,
    isDefault: false,
    availabilityStatus: 'roadmap_preview',
  },
];

export type UiTranslationKey =
  | 'nav_overview'
  | 'nav_schedule'
  | 'nav_venue'
  | 'nav_rsvp'
  | 'nav_guestbook'
  | 'nav_memories'
  | 'nav_gifting'
  | 'nav_wishlist'
  | 'hero_ZeroCommission'
  | 'hero_SendShagun'
  | 'hero_ExploreWishlist'
  | 'hero_LeaveBlessing'
  | 'hero_ShareMemory'
  | 'countdown_title_upcoming'
  | 'countdown_title_today'
  | 'countdown_title_post'
  | 'countdown_days'
  | 'countdown_hours'
  | 'countdown_minutes'
  | 'countdown_timezone_label'
  | 'section_story_kicker'
  | 'section_schedule_kicker'
  | 'section_schedule_title'
  | 'section_venue_kicker'
  | 'section_venue_title'
  | 'section_gallery_kicker'
  | 'section_gallery_title'
  | 'section_memories_kicker'
  | 'section_memories_title'
  | 'section_memories_contribute_btn'
  | 'section_memories_moderation_notice'
  | 'section_memories_child_disabled'
  | 'section_gifting_kicker'
  | 'section_gifting_title'
  | 'section_wishlist_kicker'
  | 'section_wishlist_title'
  | 'section_rsvp_kicker'
  | 'section_rsvp_title'
  | 'section_guestbook_kicker'
  | 'section_guestbook_title'
  | 'section_guestbook_write_btn'
  | 'section_guestbook_disabled'
  | 'section_guestbook_moderation_notice'
  | 'post_celebration_badge'
  | 'post_celebration_rsvp_closed'
  | 'post_celebration_gifting_closed'
  | 'rsvp_cordially_invited'
  | 'rsvp_invited_ceremonies'
  | 'rsvp_invited_seats'
  | 'rsvp_question_join'
  | 'rsvp_attending'
  | 'rsvp_maybe'
  | 'rsvp_not_attending'
  | 'rsvp_attendee_count_label'
  | 'rsvp_confirm_btn'
  | 'rsvp_update_btn'
  | 'rsvp_visit_website_btn'
  | 'rsvp_share_whatsapp_btn'
  | 'rsvp_copy_link_btn'
  | 'privacy_no_contact_exposed'
  | 'gifting_send_shagun'
  | 'gifting_wishlist_title'
  | 'gifting_contribution_amount'
  | 'gifting_pending_verification'
  | 'gifting_confirmed_contribution'
  | 'gifting_payment_failure'
  | 'gifting_unavailable'
  | 'gifting_thank_you_message'
  | 'gifting_mode_direct_upi'
  | 'gifting_mode_third_party'
  | 'nav_digital_invitation'
  | 'section_digital_invitation_kicker'
  | 'section_digital_invitation_title'
  | 'tile_explore_sections'
  | 'tile_explore_sections_sub'
  | 'tile_back_to_page'
  | 'tile_close_section'
  | 'tile_open_indicator'
  | 'tile_digital_invite_open_card'
  | 'tile_digital_invite_empty'
  | 'hero_celebration_welcome_kicker';

export const UI_TRANSLATION_DICTIONARY: Record<
  SupportedLanguageCode,
  Record<UiTranslationKey, string>
> = {
  en: {
    nav_overview: 'Overview',
    nav_schedule: 'Ceremonies',
    nav_venue: 'Venue & Map',
    nav_rsvp: 'RSVP',
    nav_guestbook: 'Guestbook',
    nav_memories: 'Memories Book',
    nav_gifting: 'Direct UPI Shagun',
    nav_wishlist: 'Gift Wishlist',
    hero_ZeroCommission: '0% Commission · 100% Direct to Host',
    hero_SendShagun: 'Send Direct UPI Shagun',
    hero_ExploreWishlist: 'Explore Gift Wishlist',
    hero_LeaveBlessing: 'Write in Guestbook',
    hero_ShareMemory: 'Contribute Photo Memory',
    countdown_title_upcoming: 'Celebration Countdown',
    countdown_title_today: 'Today is the Celebration Day!',
    countdown_title_post: 'Celebration Concluded with Gratitude',
    countdown_days: 'Days',
    countdown_hours: 'Hours',
    countdown_minutes: 'Minutes',
    countdown_timezone_label: 'Celebration Timezone',
    section_story_kicker: 'Our Journey & Story',
    section_schedule_kicker: 'Auspicious Itinerary',
    section_schedule_title: 'Ceremony Schedule',
    section_venue_kicker: 'Destination & Hospitality',
    section_venue_title: 'Venue & Travel Directions',
    section_gallery_kicker: 'Captured Moments',
    section_gallery_title: 'Celebration Photo Gallery',
    section_memories_kicker: 'Keepsake Photo & Note Archive',
    section_memories_title: 'Celebration Memories Book',
    section_memories_contribute_btn: 'Contribute Celebration Photo',
    section_memories_moderation_notice:
      'Guest photo contributions appear publicly after host review and approval.',
    section_memories_child_disabled:
      'Guest photo uploads are disabled by default for child-related celebrations to protect family privacy.',
    section_gifting_kicker: '100% Direct to Host · 0% Commission',
    section_gifting_title: 'Direct UPI Shagun & Blessings',
    section_wishlist_kicker: 'Curated Celebration Dreams',
    section_wishlist_title: 'Dedicated Gift Wishlist',
    section_rsvp_kicker: 'Confirm Your Presence',
    section_rsvp_title: 'Guest RSVP & Invitations',
    section_guestbook_kicker: 'Warm Wishes & Ashirwad',
    section_guestbook_title: 'Digital Guestbook',
    section_guestbook_write_btn: 'Leave a Wish in Guestbook',
    section_guestbook_disabled: 'The Digital Guestbook is currently closed by the host.',
    section_guestbook_moderation_notice:
      'All guestbook messages are screened for safety and never display private phone numbers or email addresses.',
    post_celebration_badge: 'Post-Celebration Thank You Showcase',
    post_celebration_rsvp_closed: 'RSVP responses are now closed as the celebration has concluded.',
    post_celebration_gifting_closed: 'Direct gifting has been closed by the host family.',
    rsvp_cordially_invited: 'Cordially Invited',
    rsvp_invited_ceremonies: 'Invited Ceremonies',
    rsvp_invited_seats: 'Invited Seats',
    rsvp_question_join: '1. Will You Join the Celebration?',
    rsvp_attending: 'Joyfully Attending',
    rsvp_maybe: 'Tentative / Maybe',
    rsvp_not_attending: 'Unable to Attend',
    rsvp_attendee_count_label: '2. Number of Attendees Joining',
    rsvp_confirm_btn: 'Confirm RSVP Response',
    rsvp_update_btn: 'Update RSVP Response',
    rsvp_visit_website_btn: 'Visit Celebration Website & Wishlist',
    rsvp_share_whatsapp_btn: 'Share My Invitation on WhatsApp',
    rsvp_copy_link_btn: 'Copy Personal RSVP Link',
    privacy_no_contact_exposed:
      'Privacy Guarantee: Guest phone numbers, email addresses, and other guests are never exposed publicly.',
    gifting_send_shagun: 'Send Shagun',
    gifting_wishlist_title: 'Gift Wishlist',
    gifting_contribution_amount: 'Contribution Amount',
    gifting_pending_verification: 'Pending Verification',
    gifting_confirmed_contribution: 'Confirmed Contribution',
    gifting_payment_failure: 'Payment Failure',
    gifting_unavailable: 'Gifting Unavailable',
    gifting_thank_you_message: 'Thank you for your generous blessing and contribution!',
    gifting_mode_direct_upi: 'Direct UPI Mode (Manual Bahi-Khata Verification)',
    gifting_mode_third_party: 'Third-Party Verified Mode (Simulated Dynamic QR)',
    nav_digital_invitation: 'Digital Invite',
    section_digital_invitation_kicker: 'Curated E-Invitation Card',
    section_digital_invitation_title: 'Digital Invitation Card',
    tile_explore_sections: 'Explore Celebration Sections',
    tile_explore_sections_sub: 'Select any tile below to open ceremony details, venue directions, memories, RSVP, or blessings.',
    tile_back_to_page: 'Back to Celebration Page',
    tile_close_section: 'Close Section',
    tile_open_indicator: 'Tap to Open',
    tile_digital_invite_open_card: 'Open Full Digital Card',
    tile_digital_invite_empty: 'The host family is finalising the published Digital Invitation Card. Meanwhile, explore schedules, RSVP info, and gift wishlist below.',
    hero_celebration_welcome_kicker: 'Celebration Website & Blessings',
  },
  hi: {
    nav_overview: 'समारोह परिचय',
    nav_schedule: 'कार्यक्रम विवरण',
    nav_venue: 'स्थान एवं दिशाएं',
    nav_rsvp: 'आरएसवीपी (उपस्थिति)',
    nav_guestbook: 'शुभकामना पुस्तिका',
    nav_memories: 'स्मृति एल्बम',
    nav_gifting: 'डायरेक्ट UPI शगुन',
    nav_wishlist: 'उपहार विशलिस्ट',
    hero_ZeroCommission: '0% कमीशन · 100% सीधा परिवार के बैंक खाते में',
    hero_SendShagun: 'डायरेक्ट UPI शगुन भेजें',
    hero_ExploreWishlist: 'उपहार विशलिस्ट देखें',
    hero_LeaveBlessing: 'शुभकामना संदेश लिखें',
    hero_ShareMemory: 'उत्सव फोटो साझा करें',
    countdown_title_upcoming: 'शुभ समारोह उलटी गिनती',
    countdown_title_today: 'आज शुभ उत्सव का दिन है!',
    countdown_title_post: 'आपकी उपस्थिति एवं आशीर्वाद के लिए हार्दिक आभार',
    countdown_days: 'दिन',
    countdown_hours: 'घंटे',
    countdown_minutes: 'मिनट',
    countdown_timezone_label: 'समारोह समय क्षेत्र',
    section_story_kicker: 'हमारी कहानी एवं यात्रा',
    section_schedule_kicker: 'मांगलिक कार्यक्रम',
    section_schedule_title: 'समारोह समय-सारणी',
    section_venue_kicker: 'समारोह स्थल एवं आतिथ्य',
    section_venue_title: 'स्थान एवं मार्ग निर्देश',
    section_gallery_kicker: 'अनमोल पल',
    section_gallery_title: 'उत्सव फोटो गैलरी',
    section_memories_kicker: 'यादगार तस्वीरें एवं संदेश',
    section_memories_title: 'सेलिब्रेशन मेमोरीज़ बुक',
    section_memories_contribute_btn: 'उत्सव फोटो एवं स्मृति जोड़ें',
    section_memories_moderation_notice:
      'अतिथियों द्वारा भेजी गई तस्वीरें मेजबान की स्वीकृति के बाद ही सार्वजनिक रूप से प्रदर्शित होती हैं।',
    section_memories_child_disabled:
      'बच्चों से जुड़े समारोहों में पारिवारिक गोपनीयता के लिए अतिथि फोटो अपलोड डिफ़ॉल्ट रूप से बंद रहता है।',
    section_gifting_kicker: '100% सीधा परिवार को · 0% कमीशन',
    section_gifting_title: 'डायरेक्ट UPI शगुन एवं आशीर्वाद',
    section_wishlist_kicker: 'सपनों के उपहार',
    section_wishlist_title: 'उपहार विशलिस्ट',
    section_rsvp_kicker: 'अपनी उपस्थिति दर्ज करें',
    section_rsvp_title: 'अतिथि आरएसवीपी एवं निमंत्रण',
    section_guestbook_kicker: 'स्नेहिल आशीर्वाद एवं शुभकामनाएं',
    section_guestbook_title: 'डिजिटल गेस्टबुक (शुभकामना पुस्तिका)',
    section_guestbook_write_btn: 'अपना आशीर्वाद / शुभकामना लिखें',
    section_guestbook_disabled: 'डिजिटल गेस्टबुक वर्तमान में मेजबान द्वारा बंद है।',
    section_guestbook_moderation_notice:
      'सुरक्षा जांच के साथ सभी संदेश सुरक्षित रहते हैं और अतिथियों के फोन नंबर या ईमेल कभी सार्वजनिक नहीं किए जाते।',
    post_celebration_badge: 'समारोह उपरांत आभार एवं स्मृतियां',
    post_celebration_rsvp_closed: 'समारोह संपन्न होने के कारण आरएसवीपी (RSVP) अब बंद है।',
    post_celebration_gifting_closed: 'मेजबान परिवार द्वारा डिजिटल शगुन अनुभाग अब बंद कर दिया गया है।',
    rsvp_cordially_invited: 'स्नेहिल आमंत्रण',
    rsvp_invited_ceremonies: 'आमंत्रित कार्यक्रम',
    rsvp_invited_seats: 'आमंत्रित सदस्य संख्या',
    rsvp_question_join: '1. क्या आप समारोह में पधार रहे हैं?',
    rsvp_attending: 'सहर्ष उपस्थित रहेंगे',
    rsvp_maybe: 'संभावित / शीघ्र बताएंगे',
    rsvp_not_attending: 'उपस्थित होने में असमर्थ',
    rsvp_attendee_count_label: '2. पधारने वाले सदस्यों की संख्या',
    rsvp_confirm_btn: 'अपनी उपस्थिति (RSVP) दर्ज करें',
    rsvp_update_btn: 'आरएसवीपी (RSVP) अपडेट करें',
    rsvp_visit_website_btn: 'समारोह वेबसाइट एवं विशलिस्ट देखें',
    rsvp_share_whatsapp_btn: 'WhatsApp पर निमंत्रण साझा करें',
    rsvp_copy_link_btn: 'निजी RSVP लिंक कॉपी करें',
    privacy_no_contact_exposed:
      'गोपनीयता गारंटी: अतिथियों के फोन नंबर, ईमेल या पूरी अतिथि सूची कभी भी सार्वजनिक रूप से नहीं दिखाई जाती।',
    gifting_send_shagun: 'शगुन भेजें',
    gifting_wishlist_title: 'उपहार विशलिस्ट',
    gifting_contribution_amount: 'शगुन सहयोग राशि',
    gifting_pending_verification: 'सत्यापन लंबित (बही-खाता जांच)',
    gifting_confirmed_contribution: 'सत्यापित शगुन सहयोग',
    gifting_payment_failure: 'भुगतान असफल',
    gifting_unavailable: 'डिजिटल शगुन अस्थायी रूप से अनुपलब्ध है',
    gifting_thank_you_message: 'आपके स्नेहिल आशीर्वाद एवं शगुन सहयोग के लिए हार्दिक धन्यवाद!',
    gifting_mode_direct_upi: 'डायरेक्ट UPI मोड (मैनुअल बही-खाता सत्यापन)',
    gifting_mode_third_party: 'थर्ड-पार्टी ऑटो-सत्यापित मोड (सिम्युलेटेड डायनामिक QR)',
    nav_digital_invitation: 'डिजिटल निमंत्रण',
    section_digital_invitation_kicker: 'विशेष डिजिटल निमंत्रण पत्र',
    section_digital_invitation_title: 'डिजिटल निमंत्रण कार्ड',
    tile_explore_sections: 'समारोह अनुभाग देखें',
    tile_explore_sections_sub: 'कार्यक्रम विवरण, स्थान, हमारी कहानी, यादें, आरएसवीपी या आशीर्वाद खोलने के लिए किसी भी टाइल पर टैप करें।',
    tile_back_to_page: 'मुख्य समारोह पृष्ठ पर लौटें',
    tile_close_section: 'अनुभाग बंद करें',
    tile_open_indicator: 'खोलने के लिए टैप करें',
    tile_digital_invite_open_card: 'पूर्ण डिजिटल कार्ड खोलें',
    tile_digital_invite_empty: 'मेजबान परिवार शीघ्र ही प्रकाशित डिजिटल निमंत्रण कार्ड जोड़ रहा है। तब तक आप कार्यक्रम, आरएसवीपी और विशलिस्ट देख सकते हैं।',
    hero_celebration_welcome_kicker: 'स्नेहिल उत्सव वेबसाइट एवं आशीर्वाद',
  },
};

export function tLabel(
  lang: SupportedLanguageCode | string | undefined,
  key: UiTranslationKey
): string {
  const safeLang: SupportedLanguageCode = lang === 'hi' ? 'hi' : 'en';
  return (
    UI_TRANSLATION_DICTIONARY[safeLang]?.[key] ||
    UI_TRANSLATION_DICTIONARY.en[key] ||
    key
  );
}

// ============================================================================
// 2. CHILD-CELEBRATION SAFETY & GUEST CONTENT SANITIZATION / MODERATION ENGINE
// ============================================================================

export interface GuestbookModerationPolicyConfig {
  defaultModerationMode: 'auto_approve_clean' | 'hold_all_for_approval';
  maxMessageLength: number;
  maxAuthorNameLength: number;
  blockExternalUrlsInMessages: boolean;
  stripContactInfoFromMessages: boolean;
  blockedKeywords: string[];
}

export const DEFAULT_GUESTBOOK_MODERATION_CONFIG: GuestbookModerationPolicyConfig = {
  defaultModerationMode: 'auto_approve_clean',
  maxMessageLength: 500,
  maxAuthorNameLength: 80,
  blockExternalUrlsInMessages: true,
  stripContactInfoFromMessages: true,
  blockedKeywords: [
    'casino',
    'betting',
    'crypto airdrop',
    'loan instant',
    'viagra',
    'phishing',
    'free bitcoin',
    'telegram.me',
    'whatsapp.com/channel',
  ],
};

/**
 * Detects whether a celebration is child-related (Naming Ceremony, Baby Shower,
 * or child/1st/kid Birthday) so guest photo uploads remain disabled by default
 * and guestbook moderation stays strict.
 */
export function isChildRelatedCelebration(params: {
  category?: CelebrationCategorySlug | string;
  coupleNames?: string;
  storyQuote?: string;
}): boolean {
  const cat = (params.category || '').toString().toLowerCase().trim();
  if (
    cat === 'naming_ceremony' ||
    cat === 'naming ceremony' ||
    cat === 'baby_shower' ||
    cat === 'baby shower'
  ) {
    return true;
  }
  if (cat === 'birthday') {
    const text = `${params.coupleNames || ''} ${params.storyQuote || ''}`.toLowerCase();
    if (
      /\b(1st|first|2nd|3rd|4th|5th|baby|kid|child|little|toddler|infant|naamkaran|mundan)\b/i.test(
        text
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves whether guest photo contributions to the Celebration Memories Book
 * are currently enabled for a celebration.
 * - Requires Memories Book entitlement (`canUseMemoriesBook`)
 * - Disabled by default for child-related celebrations unless the host explicitly overrides `allowGuestMemoryUploads === true`
 * - Enabled by default for adult celebrations when Memories Book is active unless host sets `allowGuestMemoryUploads === false`
 */
export function isGuestMemoriesContributionAllowed(params: {
  canUseMemoriesBook: boolean;
  memoriesSectionEnabled: boolean;
  category?: CelebrationCategorySlug | string;
  coupleNames?: string;
  storyQuote?: string;
  explicitAllowGuestMemoryUploads?: boolean;
  platformGuestMemoriesEnabled?: boolean;
}): {
  allowed: boolean;
  isChildCelebrationDefaultOff: boolean;
  reason?: string;
} {
  if (params.platformGuestMemoriesEnabled === false) {
    return {
      allowed: false,
      isChildCelebrationDefaultOff: false,
      reason: 'Guest photo contributions are temporarily disabled by platform administration.',
    };
  }
  if (!params.canUseMemoriesBook) {
    return {
      allowed: false,
      isChildCelebrationDefaultOff: false,
      reason: 'Celebration Memories Book requires Maharaja+ membership or the Memories Book add-on.',
    };
  }
  if (!params.memoriesSectionEnabled) {
    return {
      allowed: false,
      isChildCelebrationDefaultOff: false,
      reason: 'The Celebration Memories Book section is currently disabled by the host.',
    };
  }

  const isChild = isChildRelatedCelebration({
    category: params.category,
    coupleNames: params.coupleNames,
    storyQuote: params.storyQuote,
  });

  if (typeof params.explicitAllowGuestMemoryUploads === 'boolean') {
    if (!params.explicitAllowGuestMemoryUploads) {
      return {
        allowed: false,
        isChildCelebrationDefaultOff: isChild,
        reason: isChild
          ? 'Guest photo contributions are disabled by default for child-related celebrations.'
          : 'Guest photo contributions are disabled by the host.',
      };
    }
    return {
      allowed: true,
      isChildCelebrationDefaultOff: isChild,
    };
  }

  if (isChild) {
    return {
      allowed: false,
      isChildCelebrationDefaultOff: true,
      reason:
        'Guest photo contributions are disabled by default for child-related celebrations to protect family privacy.',
    };
  }

  return {
    allowed: true,
    isChildCelebrationDefaultOff: false,
  };
}

export interface SanitizedGuestSubmissionResult {
  valid: boolean;
  error?: string;
  sanitizedAuthorName: string;
  sanitizedRelation: string;
  sanitizedTitle: string;
  sanitizedMessage: string;
  sanitizedPhotoUrl?: string;
  flaggedForReview: boolean;
}

const MALICIOUS_SCRIPT_PATTERN =
  /<\s*\/?\s*(script|iframe|object|embed|svg|math|style|link|meta|form|input|button)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|on(error|load|click|mouseover|focus|blur|submit)\s*=/i;

const EXTERNAL_URL_IN_TEXT_PATTERN =
  /\b(https?:\/\/|www\.|[a-z0-9-]+\.(com|in|org|net|io|co|me|xyz|ly|gl|to)\/\S*)/i;

const EMAIL_IN_TEXT_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE_IN_TEXT_PATTERN = /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/;

export function stripHtmlAndControlChars(raw: string, maxLen: number): string {
  return (raw || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function validateAndSanitizeGuestSubmission(params: {
  authorName: string;
  relation?: string;
  title?: string;
  message: string;
  photoUrl?: string;
  moderationConfig?: GuestbookModerationPolicyConfig;
  requirePhotoUrl?: boolean;
}): SanitizedGuestSubmissionResult {
  const cfg = params.moderationConfig || DEFAULT_GUESTBOOK_MODERATION_CONFIG;
  const rawCombined = `${params.authorName || ''} ${params.relation || ''} ${
    params.title || ''
  } ${params.message || ''}`;

  // 1. Block script injection, XSS payloads, or dangerous URI schemes immediately
  if (MALICIOUS_SCRIPT_PATTERN.test(rawCombined)) {
    return {
      valid: false,
      error:
        'Security check failed: HTML tags, scripts, or executable expressions are not permitted.',
      sanitizedAuthorName: '',
      sanitizedRelation: '',
      sanitizedTitle: '',
      sanitizedMessage: '',
      flaggedForReview: true,
    };
  }

  // 2. Block external URLs or spam links inside message or author fields
  if (cfg.blockExternalUrlsInMessages && EXTERNAL_URL_IN_TEXT_PATTERN.test(rawCombined)) {
    return {
      valid: false,
      error:
        'For guest safety, web links and URLs are not permitted inside guestbook or memory messages.',
      sanitizedAuthorName: '',
      sanitizedRelation: '',
      sanitizedTitle: '',
      sanitizedMessage: '',
      flaggedForReview: true,
    };
  }

  // 3. Block abusive / spam keywords configured by Super Admin
  const lowerCombined = rawCombined.toLowerCase();
  for (const kw of cfg.blockedKeywords || []) {
    const cleanKw = kw.trim().toLowerCase();
    if (cleanKw && lowerCombined.includes(cleanKw)) {
      return {
        valid: false,
        error:
          'Your message contains restricted spam or promotional terms and could not be submitted.',
        sanitizedAuthorName: '',
        sanitizedRelation: '',
        sanitizedTitle: '',
        sanitizedMessage: '',
        flaggedForReview: true,
      };
    }
  }

  // 4. Prevent public exposure of guest contact information (emails/phone numbers in public message body)
  if (
    cfg.stripContactInfoFromMessages &&
    (EMAIL_IN_TEXT_PATTERN.test(rawCombined) || PHONE_IN_TEXT_PATTERN.test(rawCombined))
  ) {
    return {
      valid: false,
      error:
        'To protect your privacy, please do not include phone numbers or email addresses in public messages.',
      sanitizedAuthorName: '',
      sanitizedRelation: '',
      sanitizedTitle: '',
      sanitizedMessage: '',
      flaggedForReview: true,
    };
  }

  const sanitizedAuthorName = stripHtmlAndControlChars(
    params.authorName,
    cfg.maxAuthorNameLength || 80
  );
  const sanitizedRelation =
    stripHtmlAndControlChars(params.relation || 'Invited Guest', 60) || 'Invited Guest';
  const sanitizedTitle = stripHtmlAndControlChars(
    params.title || 'Celebration Memory',
    90
  );
  const sanitizedMessage = stripHtmlAndControlChars(
    params.message,
    cfg.maxMessageLength || 500
  );

  if (sanitizedAuthorName.length < 2) {
    return {
      valid: false,
      error: 'Please enter your name (at least 2 characters).',
      sanitizedAuthorName,
      sanitizedRelation,
      sanitizedTitle,
      sanitizedMessage,
      flaggedForReview: false,
    };
  }

  if (sanitizedMessage.length < 3) {
    return {
      valid: false,
      error: 'Please enter a celebration wish or caption (at least 3 characters).',
      sanitizedAuthorName,
      sanitizedRelation,
      sanitizedTitle,
      sanitizedMessage,
      flaggedForReview: false,
    };
  }

  // 5. Validate optional or required photo URL (must be https:// or /images/... or data:image/(jpeg|png|webp))
  let sanitizedPhotoUrl: string | undefined;
  if (params.photoUrl && params.photoUrl.trim()) {
    const rawUrl = params.photoUrl.trim();
    const isSafeAsset =
      /^https:\/\/res\.cloudinary\.com\//i.test(rawUrl) ||
      /^https:\/\/images\.unsplash\.com\//i.test(rawUrl) ||
      /^\/images\/[a-zA-Z0-9._/-]+$/i.test(rawUrl) ||
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(rawUrl);

    if (!isSafeAsset || MALICIOUS_SCRIPT_PATTERN.test(rawUrl)) {
      return {
        valid: false,
        error:
          'Invalid photo URL. Only verified JPG, PNG, or WebP images uploaded via the Shagunly media pipeline are allowed.',
        sanitizedAuthorName,
        sanitizedRelation,
        sanitizedTitle,
        sanitizedMessage,
        flaggedForReview: true,
      };
    }
    sanitizedPhotoUrl = rawUrl;
  } else if (params.requirePhotoUrl) {
    return {
      valid: false,
      error: 'Please upload a celebration photograph (JPG, PNG, or WebP up to 5 MB).',
      sanitizedAuthorName,
      sanitizedRelation,
      sanitizedTitle,
      sanitizedMessage,
      flaggedForReview: false,
    };
  }

  return {
    valid: true,
    sanitizedAuthorName,
    sanitizedRelation,
    sanitizedTitle,
    sanitizedMessage,
    sanitizedPhotoUrl,
    flaggedForReview: cfg.defaultModerationMode === 'hold_all_for_approval',
  };
}

// ============================================================================
// 3. TIMEZONE-AWARE CELEBRATION COUNTDOWN & LIFECYCLE ENGINE
// ============================================================================

export type CelebrationLifecyclePhase =
  | 'upcoming'
  | 'celebration_day'
  | 'post_celebration';

export interface CelebrationCountdownSnapshot {
  phase: CelebrationLifecyclePhase;
  targetDateIso: string;
  timezone: string;
  days: number;
  hours: number;
  minutes: number;
  headlineEn: string;
  headlineHi: string;
  sublineEn: string;
  sublineHi: string;
}

export const SUPPORTED_CELEBRATION_TIMEZONES = [
  { id: 'Asia/Kolkata', label: 'India Standard Time (IST · Asia/Kolkata · UTC+5:30)' },
  { id: 'Asia/Dubai', label: 'Gulf Standard Time (GST · Asia/Dubai · UTC+4:00)' },
  { id: 'Asia/Singapore', label: 'Singapore Time (SGT · Asia/Singapore · UTC+8:00)' },
  { id: 'Europe/London', label: 'UK Time (GMT/BST · Europe/London)' },
  { id: 'America/New_York', label: 'Eastern Time (ET · America/New_York)' },
  { id: 'UTC', label: 'Coordinated Universal Time (UTC)' },
];

const MONTH_INDEX_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/**
 * Parses human-readable celebration date strings such as:
 * - "18–20 February 2027"
 * - "14 December 2026"
 * - "2027-02-18"
 * Returns `{ startMs, endMs }` representing the start and end of the celebration window.
 */
export function parseCelebrationDateWindow(rawDateStr: string | undefined): {
  startMs: number;
  endMs: number;
  isoDate: string;
} {
  const clean = (rawDateStr || '').trim();
  // Try range format e.g. "18–20 February 2027" or "18-20 Feb 2027"
  const rangeMatch = clean.match(
    /^(\d{1,2})\s*[–-]\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/
  );
  if (rangeMatch) {
    const startDay = Number(rangeMatch[1]);
    const endDay = Number(rangeMatch[2]);
    const monthName = rangeMatch[3].toLowerCase();
    const year = Number(rangeMatch[4]);
    const monthIdx = MONTH_INDEX_MAP[monthName] ?? 0;
    const startMs = Date.UTC(year, monthIdx, startDay, 4, 30, 0); // 10:00 AM IST
    const endMs = Date.UTC(year, monthIdx, endDay, 18, 29, 59); // 11:59 PM IST
    const isoDate = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(
      startDay
    ).padStart(2, '0')}`;
    return { startMs, endMs, isoDate };
  }

  // Try single date e.g. "14 December 2026"
  const singleMatch = clean.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (singleMatch) {
    const day = Number(singleMatch[1]);
    const monthName = singleMatch[2].toLowerCase();
    const year = Number(singleMatch[3]);
    const monthIdx = MONTH_INDEX_MAP[monthName] ?? 0;
    const startMs = Date.UTC(year, monthIdx, day, 4, 30, 0);
    const endMs = Date.UTC(year, monthIdx, day, 18, 29, 59);
    const isoDate = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(
      day
    ).padStart(2, '0')}`;
    return { startMs, endMs, isoDate };
  }

  // Try ISO or fallback Date.parse
  const parsed = Date.parse(clean);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    const startMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 4, 30, 0);
    const endMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 18, 29, 59);
    return {
      startMs,
      endMs,
      isoDate: d.toISOString().slice(0, 10),
    };
  }

  // Default fallback: 75 days in the future
  const fallback = Date.now() + 75 * 86400 * 1000;
  const d = new Date(fallback);
  return {
    startMs: fallback,
    endMs: fallback + 86400 * 1000,
    isoDate: d.toISOString().slice(0, 10),
  };
}

export function computeCelebrationCountdownState(params: {
  weddingDateDisplay?: string;
  timezone?: string;
  nowMs?: number;
  postCelebrationModeEnabled?: boolean;
  celebrationDayMessage?: string;
  postCelebrationMessage?: string;
  coupleNames?: string;
}): CelebrationCountdownSnapshot {
  const now = params.nowMs ?? Date.now();
  const timezone = params.timezone || 'Asia/Kolkata';
  const window = parseCelebrationDateWindow(params.weddingDateDisplay);
  const title = params.coupleNames || 'Our Celebration';

  if (params.postCelebrationModeEnabled || now > window.endMs) {
    return {
      phase: 'post_celebration',
      targetDateIso: window.isoDate,
      timezone,
      days: 0,
      hours: 0,
      minutes: 0,
      headlineEn:
        params.postCelebrationMessage ||
        `Thank you for celebrating with ${title}! Explore our Memories Book & Guestbook highlights below.`,
      headlineHi:
        params.postCelebrationMessage ||
        `${title} के शुभ समारोह में आपके स्नेह और आशीर्वाद के लिए हार्दिक आभार!`,
      sublineEn: 'Celebration concluded · Memories & blessings archive open',
      sublineHi: 'समारोह संपन्न · स्मृतियां एवं आशीर्वाद संग्रह',
    };
  }

  if (now >= window.startMs && now <= window.endMs) {
    return {
      phase: 'celebration_day',
      targetDateIso: window.isoDate,
      timezone,
      days: 0,
      hours: 0,
      minutes: 0,
      headlineEn:
        params.celebrationDayMessage ||
        `Today is the auspicious celebration day for ${title}! We welcome you with joy.`,
      headlineHi:
        params.celebrationDayMessage ||
        `आज ${title} के शुभ उत्सव का दिन है! आपका हार्दिक स्वागत एवं अभिनंदन।`,
      sublineEn: `Live Celebration Day (${timezone})`,
      sublineHi: `आज का शुभ समारोह (${timezone})`,
    };
  }

  const diffMs = Math.max(0, window.startMs - now);
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return {
    phase: 'upcoming',
    targetDateIso: window.isoDate,
    timezone,
    days,
    hours,
    minutes,
    headlineEn: `Counting down to ${title}`,
    headlineHi: `${title} के शुभ समारोह की उलटी गिनती`,
    sublineEn: `${params.weddingDateDisplay || window.isoDate} · Timezone: ${timezone}`,
    sublineHi: `${params.weddingDateDisplay || window.isoDate} · समय क्षेत्र: ${timezone}`,
  };
}

// ============================================================================
// 4. CUSTOMIZABLE GUEST REMINDER TEMPLATES (MANUAL WHATSAPP & COPY ONLY)
// ============================================================================

export type GuestReminderCategoryKey =
  | 'pending_rsvp'
  | 'upcoming_celebration'
  | 'individual_ceremony'
  | 'venue_schedule_change'
  | 'post_celebration_thank_you';

export interface GuestReminderTemplateSpec {
  id: string;
  category: GuestReminderCategoryKey;
  labelEn: string;
  labelHi: string;
  description: string;
  bodyEn: string;
  bodyHi: string;
  updatedAtIso: string;
}

export const DEFAULT_GUEST_REMINDER_TEMPLATES: GuestReminderTemplateSpec[] = [
  {
    id: 'rem_pending_rsvp',
    category: 'pending_rsvp',
    labelEn: 'Pending RSVP Response Reminder',
    labelHi: 'आरएसवीपी (RSVP) पुष्टि अनुस्मारक',
    description:
      'Polite follow-up for invited guests whose RSVP status is still awaiting response.',
    bodyEn:
      'Namaste {{guestName}}! Warm greetings from the family of {{celebrationTitle}}. We would be honoured by your presence on {{date}} in {{city}}. Kindly confirm your RSVP (up to {{invitedCount}} seat(s) reserved for you) using your private invitation link: {{rsvpUrl}}',
    bodyHi:
      'नमस्ते {{guestName}} जी! {{celebrationTitle}} के शुभ अवसर पर ({{date}}, {{city}}) आपकी उपस्थिति हमारे लिए अत्यंत हर्ष का विषय होगी। कृपया अपने निजी निमंत्रण लिंक से अपनी उपस्थिति (RSVP) दर्ज करें: {{rsvpUrl}}',
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'rem_upcoming_celebration',
    category: 'upcoming_celebration',
    labelEn: 'Upcoming Celebration Countdown Reminder',
    labelHi: 'आगामी शुभ समारोह अनुस्मारक',
    description:
      'Warm countdown reminder ahead of the celebration with venue and website details.',
    bodyEn:
      'Dear {{guestName}}, only a few days remain until {{celebrationTitle}} on {{date}} at {{venue}}, {{city}}! View the ceremony schedule, directions, and celebration website here: {{websiteUrl}} (Your Personal RSVP: {{rsvpUrl}})',
    bodyHi:
      'प्रिय {{guestName}} जी, {{celebrationTitle}} ({{date}}, स्थान: {{venue}}, {{city}}) की शुभ घड़ी निकट आ गई है! कार्यक्रम विवरण एवं दिशा-निर्देश यहाँ देखें: {{websiteUrl}}',
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'rem_individual_ceremony',
    category: 'individual_ceremony',
    labelEn: 'Individual Ceremony Invitation Reminder',
    labelHi: 'विशेष मांगलिक कार्यक्रम अनुस्मारक',
    description:
      'Focused reminder for a specific assigned ceremony (e.g. Haldi, Sangeet, Puja, Reception).',
    bodyEn:
      'Namaste {{guestName}}! We eagerly look forward to welcoming you for "{{ceremonyName}}" as part of {{celebrationTitle}} ({{date}}, {{venue}}). Your assigned ceremonies & private RSVP link: {{rsvpUrl}}',
    bodyHi:
      'नमस्ते {{guestName}} जी! {{celebrationTitle}} के अंतर्गत "{{ceremonyName}}" कार्यक्रम ({{date}}, {{venue}}) में हम आपका हार्दिक स्वागत करने के लिए उत्सुक हैं। विवरण देखें: {{rsvpUrl}}',
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'rem_venue_schedule_change',
    category: 'venue_schedule_change',
    labelEn: 'Venue or Schedule Update Notice',
    labelHi: 'स्थान / समय-सारणी अपडेट सूचना',
    description:
      'Important notice when ceremony timings or venue hall details have been updated.',
    bodyEn:
      'Important Update for {{guestName}}: Kindly note the updated schedule and venue details for {{celebrationTitle}} — {{date}} at {{venue}}, {{city}}. Please check the latest itinerary on your personal link: {{rsvpUrl}}',
    bodyHi:
      'महत्वपूर्ण सूचना ({{guestName}} जी): कृपया {{celebrationTitle}} के नवीनतम समय एवं स्थान ({{date}}, {{venue}}, {{city}}) का विवरण अपने निमंत्रण लिंक पर देखें: {{rsvpUrl}}',
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'rem_post_celebration_thank_you',
    category: 'post_celebration_thank_you',
    labelEn: 'Post-Celebration Thank-You & Memories Message',
    labelHi: 'समारोह उपरांत हार्दिक आभार एवं स्मृतियां',
    description:
      'Heartfelt thank-you note after the celebration inviting guests to view the Memories Book and Guestbook.',
    bodyEn:
      'Dear {{guestName}}, thank you from the bottom of our hearts for your blessings and love at {{celebrationTitle}}! We have published our Celebration Memories Book & Guestbook highlights here: {{websiteUrl}}',
    bodyHi:
      'प्रिय {{guestName}} जी, {{celebrationTitle}} में आपके स्नेह, उपस्थिति और आशीर्वाद के लिए हृदय से धन्यवाद! समारोह की यादगार तस्वीरें (Memories Book) और शुभकामनाएं यहाँ देखें: {{websiteUrl}}',
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
];

export function interpolateReminderTemplate(params: {
  templateText: string;
  guestName: string;
  celebrationTitle: string;
  date: string;
  city: string;
  venue: string;
  ceremonyName?: string;
  invitedCount?: number;
  rsvpUrl: string;
  websiteUrl: string;
}): string {
  const replacements: Record<string, string> = {
    '{{guestName}}': params.guestName || 'Honoured Guest',
    '{{celebrationTitle}}': params.celebrationTitle || 'Our Celebration',
    '{{date}}': params.date || 'Upcoming Date',
    '{{city}}': params.city || '',
    '{{venue}}': params.venue || 'Celebration Venue',
    '{{ceremonyName}}': params.ceremonyName || 'Main Ceremony',
    '{{invitedCount}}': String(Math.max(1, params.invitedCount || 1)),
    '{{rsvpUrl}}': params.rsvpUrl,
    '{{websiteUrl}}': params.websiteUrl,
  };

  let output = params.templateText || '';
  for (const [token, val] of Object.entries(replacements)) {
    output = output.split(token).join(val);
  }
  return output.trim();
}

/**
 * Generates a manual user-triggered WhatsApp share link (`https://wa.me/...`).
 * Zero paid WhatsApp Business APIs, zero automated background messaging.
 */
export function buildManualWhatsAppShareUrl(params: {
  messageText: string;
  mobileNumber?: string;
}): string {
  const cleanDigits = (params.mobileNumber || '').replace(/[^\d]/g, '');
  const encodedText = encodeURIComponent(params.messageText);
  if (cleanDigits.length >= 10) {
    const normalizedPhone =
      cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
    return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}

// ============================================================================
// 5. PRIVACY-CONSCIOUS HOST ENGAGEMENT ANALYTICS ENGINE
// ============================================================================

export type MetricDataProvenance =
  | 'verified_record'
  | 'simulated_demo'
  | 'estimated_aggregate';

export interface ProvenanceTaggedMetric {
  value: number;
  provenance: MetricDataProvenance;
  provenanceLabel: string;
  description: string;
}

export interface CelebrationEngagementAnalyticsSnapshot {
  weddingId: string;
  celebrationTitle: string;
  categoryLabel: string;
  websiteVisits: ProvenanceTaggedMetric;
  invitationLinkOpens: ProvenanceTaggedMetric;
  rsvpAcceptedCards: ProvenanceTaggedMetric;
  rsvpConfirmedAttendees: ProvenanceTaggedMetric;
  rsvpDeclinedCards: ProvenanceTaggedMetric;
  rsvpMaybeCards: ProvenanceTaggedMetric;
  rsvpPendingCards: ProvenanceTaggedMetric;
  guestbookApprovedCount: ProvenanceTaggedMetric;
  guestbookPendingCount: ProvenanceTaggedMetric;
  guestbookHiddenCount: ProvenanceTaggedMetric;
  memoriesApprovedCount: ProvenanceTaggedMetric;
  memoriesPendingGuestCount: ProvenanceTaggedMetric;
  memoriesTotalCount: ProvenanceTaggedMetric;
  ceremonyAttendance: Array<{
    ceremonyTitle: string;
    invitedAttendees: number;
    attendingAttendees: number;
    provenance: MetricDataProvenance;
  }>;
  privacyNotice: string;
}

export function computeCelebrationEngagementAnalytics(
  wedding: DemoWeddingData
): CelebrationEngagementAnalyticsSnapshot {
  const guests: ManagedCelebrationGuest[] = (wedding.managedGuests || []).map((g) =>
    normalizeGuestRecord(g, wedding.ownerUserId)
  );
  const ceremonies = wedding.events || [];
  const rsvpStats = computeGuestRsvpAnalytics(guests, ceremonies);
  const profile = getCelebrationProfile(wedding.celebrationCategory);

  const hasSeededDemoGuests =
    guests.length > 0 && guests.every((g) => Boolean(g.isSeededDemo));
  const recordProvenance: MetricDataProvenance = hasSeededDemoGuests
    ? 'simulated_demo'
    : 'verified_record';
  const recordProvenanceLabel =
    recordProvenance === 'verified_record'
      ? 'Verified Host Record'
      : 'Simulated Demo Seed';

  let acceptedCards = 0;
  let declinedCards = 0;
  let maybeCards = 0;
  let pendingCards = 0;
  let sharedOrRespondedLinks = 0;

  for (const g of guests) {
    const rsvp = normalizeGuestRsvpForDisplay(g.rsvpStatus);
    if (rsvp === 'attending') acceptedCards += 1;
    else if (rsvp === 'not_attending') declinedCards += 1;
    else if (rsvp === 'maybe') maybeCards += 1;
    else pendingCards += 1;

    if (
      g.invitationStatus === 'shared_manual' ||
      rsvp !== 'awaiting_response' ||
      Boolean(g.rsvpRespondedAtIso)
    ) {
      sharedOrRespondedLinks += 1;
    }
  }

  const guestbook: GuestbookItem[] = wedding.guestbook || [];
  const gbApproved = guestbook.filter((g) => (g.status || 'approved') === 'approved').length;
  const gbPending = guestbook.filter((g) => g.status === 'pending').length;
  const gbHidden = guestbook.filter((g) => g.status === 'hidden').length;

  const memories: WebsiteMemoryItem[] =
    (wedding.memories && wedding.memories.length > 0
      ? wedding.memories
      : wedding.themeConfig?.memoriesItems) || [];
  const memApproved = memories.filter(
    (m) => (m.status || 'approved') === 'approved'
  ).length;
  const memPending = memories.filter((m) => m.status === 'pending').length;

  // Deterministic session counter + aggregate estimation (no cookies/IP tracking/fingerprinting)
  const localVisitCounter = Math.max(
    0,
    Number(wedding.themeConfig?.analyticsCounters?.websiteViewsCount || 0)
  );
  const localRsvpOpenCounter = Math.max(
    0,
    Number(wedding.themeConfig?.analyticsCounters?.rsvpLinkOpensCount || 0)
  );

  const estimatedVisits =
    localVisitCounter > 0
      ? localVisitCounter
      : Math.max(
          guests.length * 3 + gbApproved * 2 + memApproved,
          sharedOrRespondedLinks * 2
        );

  const estimatedLinkOpens =
    localRsvpOpenCounter > 0
      ? localRsvpOpenCounter
      : Math.max(sharedOrRespondedLinks, acceptedCards + declinedCards + maybeCards);

  return {
    weddingId: wedding.id || 'wedding_default',
    celebrationTitle: wedding.coupleNames,
    categoryLabel: profile.title,
    websiteVisits: {
      value: estimatedVisits,
      provenance:
        localVisitCounter > 0 ? 'verified_record' : 'estimated_aggregate',
      provenanceLabel:
        localVisitCounter > 0
          ? 'Verified Session Counter'
          : 'Estimated Aggregate (Privacy-Safe)',
      description:
        'Aggregate page views without IP tracking, third-party cookies, or device fingerprinting.',
    },
    invitationLinkOpens: {
      value: estimatedLinkOpens,
      provenance:
        localRsvpOpenCounter > 0 ? 'verified_record' : 'estimated_aggregate',
      provenanceLabel:
        localRsvpOpenCounter > 0
          ? 'Verified Token Opens'
          : 'Estimated from Shared & Responded Links',
      description:
        'Tokenized RSVP invitation opens across invited guest cards.',
    },
    rsvpAcceptedCards: {
      value: acceptedCards,
      provenance: recordProvenance,
      provenanceLabel: recordProvenanceLabel,
      description: `${rsvpStats.confirmedAttendeesCount} total confirmed attendees across ${acceptedCards} invitation card(s).`,
    },
    rsvpConfirmedAttendees: {
      value: rsvpStats.confirmedAttendeesCount,
      provenance: recordProvenance,
      provenanceLabel: recordProvenanceLabel,
      description: 'Confirmed attendee headcount across accepted RSVPs.',
    },
    rsvpDeclinedCards: {
      value: declinedCards,
      provenance: recordProvenance,
      provenanceLabel: recordProvenanceLabel,
      description: `${rsvpStats.declinedAttendeesCount} invited seat(s) unable to attend.`,
    },
    rsvpMaybeCards: {
      value: maybeCards,
      provenance: recordProvenance,
      provenanceLabel: recordProvenanceLabel,
      description: `${rsvpStats.maybeAttendeesCount} tentative attendee seat(s).`,
    },
    rsvpPendingCards: {
      value: pendingCards,
      provenance: recordProvenance,
      provenanceLabel: recordProvenanceLabel,
      description: `${rsvpStats.awaitingAttendeesCount} attendee seat(s) awaiting RSVP response.`,
    },
    guestbookApprovedCount: {
      value: gbApproved,
      provenance: 'verified_record',
      provenanceLabel: 'Verified Guestbook Ledger',
      description: 'Approved wishes publicly visible on the celebration website.',
    },
    guestbookPendingCount: {
      value: gbPending,
      provenance: 'verified_record',
      provenanceLabel: 'Verified Moderation Queue',
      description: 'Guestbook submissions awaiting host approval.',
    },
    guestbookHiddenCount: {
      value: gbHidden,
      provenance: 'verified_record',
      provenanceLabel: 'Verified Moderation Queue',
      description: 'Guestbook entries hidden by host moderation.',
    },
    memoriesApprovedCount: {
      value: memApproved,
      provenance: 'verified_record',
      provenanceLabel: 'Verified Memories Archive',
      description: 'Approved celebration photographs and notes displayed in the Memories Book.',
    },
    memoriesPendingGuestCount: {
      value: memPending,
      provenance: 'verified_record',
      provenanceLabel: 'Verified Moderation Queue',
      description: 'Guest-contributed photographs awaiting host review before public display.',
    },
    memoriesTotalCount: {
      value: memories.length,
      provenance: 'verified_record',
      provenanceLabel: 'Verified Memories Archive',
      description: 'Total host and guest memory entries.',
    },
    ceremonyAttendance: rsvpStats.byCeremony.map((c) => ({
      ...c,
      provenance: recordProvenance,
    })),
    privacyNotice:
      'Privacy-First Analytics: Shagunly never collects guest IP addresses, device fingerprints, or third-party tracking cookies. All metrics are derived from first-party RSVP tokens, moderated guestbook entries, and aggregate counters.',
  };
}

/**
 * Helper to build the personalized invitation share package for a single guest record,
 * reusing the existing Phase 3 `rsvpToken` without generating duplicate tokens.
 */
export function buildPersonalizedGuestInvitationSharePackage(params: {
  guest: ManagedCelebrationGuest;
  wedding: DemoWeddingData;
  language?: SupportedLanguageCode;
  origin?: string;
}): {
  guestId: string;
  guestDisplayName: string;
  rsvpToken: string;
  rsvpUrl: string;
  websiteUrl: string;
  assignedCeremonies: string[];
  invitedAttendees: number;
  personalizedMessageEn: string;
  personalizedMessageHi: string;
  whatsAppShareUrlEn: string;
  whatsAppShareUrlHi: string;
} {
  const norm = normalizeGuestRecord(params.guest, params.wedding.ownerUserId);
  const safeToken = norm.rsvpToken || 'rsvp_guest_token';
  const rsvpUrl = buildGuestSpecificRsvpUrl(safeToken, params.origin);
  const baseOrigin =
    params.origin ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://shagunshri.in');
  const websiteUrl = `${baseOrigin}/celebration/${encodeURIComponent(params.wedding.slug)}`;
  const assignedCeremonies =
    norm.assignedEvents && norm.assignedEvents.length > 0
      ? norm.assignedEvents
      : ['Main Celebration'];
  const invitedAttendees = getGuestInvitedAttendees(norm);
  const venueDisplay = params.wedding.privacy?.hideVenue
    ? params.wedding.city
    : `${params.wedding.venue}, ${params.wedding.city}`;

  const personalizedMessageEn = `Namaste ${norm.name}! You and your family (${invitedAttendees} seat(s) reserved) are cordially invited to ${params.wedding.coupleNames} on ${params.wedding.weddingDate} at ${venueDisplay}. Invited Ceremonies: ${assignedCeremonies.join(', ')}. Confirm your private RSVP here: ${rsvpUrl}`;

  const personalizedMessageHi = `नमस्ते ${norm.name} जी! ${params.wedding.coupleNames} (${params.wedding.weddingDate}, ${venueDisplay}) के शुभ अवसर पर आप सादर आमंत्रित हैं (आमंत्रित कार्यक्रम: ${assignedCeremonies.join(', ')} · ${invitedAttendees} सदस्य)। कृपया अपने निजी लिंक से RSVP दर्ज करें: ${rsvpUrl}`;

  return {
    guestId: norm.id || 'guest_id',
    guestDisplayName: norm.name || norm.fullName || 'Honoured Guest',
    rsvpToken: safeToken,
    rsvpUrl,
    websiteUrl,
    assignedCeremonies,
    invitedAttendees,
    personalizedMessageEn,
    personalizedMessageHi,
    whatsAppShareUrlEn: buildManualWhatsAppShareUrl({
      messageText: personalizedMessageEn,
      mobileNumber: norm.mobileNumber,
    }),
    whatsAppShareUrlHi: buildManualWhatsAppShareUrl({
      messageText: personalizedMessageHi,
      mobileNumber: norm.mobileNumber,
    }),
  };
}
