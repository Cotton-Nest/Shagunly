/**
 * ShagunShri V2.0 — Phase 2: Multi-Celebration Architecture Domain Profiles
 *
 * Supports all 13 approved celebration categories with tailored terminology,
 * honoree labels, starter ceremony presets, wishlist recommendations, digital card
 * invocation/caption presets, and occasion-aware copy without breaking any
 * wedding-specific backward compatibility.
 */
import type { CelebrationCategorySlug } from './membershipArchitecture';
import { SHAGUNLY_IMAGES, type WishlistGoal } from './shagunlyData';

export type CanonicalCelebrationSlug =
  | 'wedding'
  | 'engagement'
  | 'birthday'
  | 'anniversary'
  | 'housewarming'
  | 'naming_ceremony'
  | 'baby_shower'
  | 'farewell'
  | 'graduation'
  | 'retirement'
  | 'business_inauguration'
  | 'religious_celebration'
  | 'custom_celebration';

export interface CelebrationStarterEvent {
  title: string;
  time: string;
  dressCode: string;
  description: string;
}

export interface CelebrationStarterGoal {
  title: string;
  category: string;
  description: string;
  coupleNote: string;
  targetAmount: number;
  image: string;
}

export interface CelebrationProfile {
  slug: CanonicalCelebrationSlug;
  title: string;
  hindiSubtitle: string;
  shortTag: string;
  celebrationNoun: string;
  hasSecondHonoree: boolean;
  requireSecondHonoree: boolean;
  honoreeHeading: string;
  honoreeOneLabel: string;
  honoreeOnePlaceholder: string;
  honoreeTwoLabel: string;
  honoreeTwoPlaceholder: string;
  dateLabel: string;
  venueLabel: string;
  countdownSuffix: string;
  storyKicker: string;
  storyHeading: string;
  milestonesHeading: string;
  defaultHashtagPrefix: string;
  defaultWelcomeNote: string;
  defaultThankYouNote: string;
  defaultStoryExcerpt: string;
  defaultFullStory: string;
  defaultCardTitle: string;
  defaultCardHostLine: string;
  defaultInvocation: string;
  defaultQrCaption: string;
  defaultWhatsAppIntro: string;
  recommendedThemeId: string;
  eventPresets: string[];
  starterEvents: CelebrationStarterEvent[];
  starterWishlistGoals: CelebrationStarterGoal[];
}

const SLUG_ALIAS_MAP: Record<string, CanonicalCelebrationSlug> = {
  wedding: 'wedding',
  engagement: 'engagement',
  birthday: 'birthday',
  anniversary: 'anniversary',
  housewarming: 'housewarming',
  'housewarming / griha pravesh': 'housewarming',
  'griha pravesh': 'housewarming',
  naming_ceremony: 'naming_ceremony',
  'naming ceremony': 'naming_ceremony',
  naamkaran: 'naming_ceremony',
  baby_shower: 'baby_shower',
  'baby shower': 'baby_shower',
  'godh bharai': 'baby_shower',
  farewell: 'farewell',
  graduation: 'graduation',
  retirement: 'retirement',
  business_inauguration: 'business_inauguration',
  'business inauguration': 'business_inauguration',
  religious_celebration: 'religious_celebration',
  'religious celebrations': 'religious_celebration',
  'religious celebration': 'religious_celebration',
  custom_celebration: 'custom_celebration',
  'custom celebration': 'custom_celebration',
};

export function normalizeCelebrationCategorySlug(
  input?: CelebrationCategorySlug | string | null
): CanonicalCelebrationSlug {
  if (!input) return 'wedding';
  const clean = String(input).trim().toLowerCase();
  if (clean in SLUG_ALIAS_MAP) {
    return SLUG_ALIAS_MAP[clean];
  }
  return 'custom_celebration';
}

export const CELEBRATION_PROFILES: Record<CanonicalCelebrationSlug, CelebrationProfile> = {
  wedding: {
    slug: 'wedding',
    title: 'Wedding',
    hindiSubtitle: 'शुभ विवाह समारोह',
    shortTag: 'Wedding Celebration',
    celebrationNoun: 'wedding',
    hasSecondHonoree: true,
    requireSecondHonoree: true,
    honoreeHeading: 'Bride & Groom',
    honoreeOneLabel: 'Partner One Full Name',
    honoreeOnePlaceholder: 'e.g. Aarav Singhania',
    honoreeTwoLabel: 'Partner Two Full Name',
    honoreeTwoPlaceholder: 'e.g. Ananya Mehra',
    dateLabel: 'Wedding Date',
    venueLabel: 'Wedding Venue',
    countdownSuffix: 'Until Wedding Day',
    storyKicker: 'Our Love Story',
    storyHeading: 'How Our Journey Together Began',
    milestonesHeading: 'Relationship Milestones',
    defaultHashtagPrefix: 'Weds',
    defaultWelcomeNote:
      'Your presence and blessings at our wedding mean everything to us. Instead of boxed gifts, we have curated meaningful dreams we are building together.',
    defaultThankYouNote:
      'Thank you for showering our new beginning with your heartfelt blessings and love.',
    defaultStoryExcerpt:
      'Two souls, one shared journey—celebrating love, family, and a lifetime of new adventures together.',
    defaultFullStory:
      'From our very first conversation to planning our wedding celebration surrounded by our dearest family and friends, every step of our journey has been filled with gratitude.',
    defaultCardTitle: 'Main Wedding Invitation',
    defaultCardHostLine:
      'Together with our families, we joyfully invite you to celebrate our wedding.',
    defaultInvocation: '|| श्री गणेशाय नमः ||',
    defaultQrCaption: 'Scan or visit our celebration website',
    defaultWhatsAppIntro:
      'With immense joy, we invite you to celebrate our wedding and be a part of our beautiful new beginning.',
    recommendedThemeId: 'royal-heritage',
    eventPresets: [
      'Wedding ceremony',
      'Haldi',
      'Mehendi',
      'Sangeet',
      'Reception',
      'Custom event',
    ],
    starterEvents: [
      {
        title: 'Haldi & Mehendi Carnival',
        time: '11:30 AM Onwards',
        dressCode: 'Marigold Yellow & Festive Pastels',
        description: 'Traditional turmeric blessings, folk music, and sunlit Courtyard lunch.',
      },
      {
        title: 'Pheras & Grand Reception',
        time: '6:30 PM Onwards',
        dressCode: 'Royal Indian Couture',
        description: 'Sacred ceremony followed by celebratory dinner and blessings.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Dream Honeymoon Getaway',
        category: 'Dream honeymoon',
        description:
          'Contribute towards unforgettable memories on our very first journey as a married couple.',
        coupleNote: 'Thank you for making our honeymoon adventure extra special!',
        targetAmount: 180000,
        image: SHAGUNLY_IMAGES.goalHoneymoon,
      },
      {
        title: 'First Home Dining & Sanctuary Fund',
        category: 'First home',
        description:
          'Handcrafted furniture and warm essentials for our new home together.',
        coupleNote: 'Every dinner hosted at home will carry your blessings!',
        targetAmount: 150000,
        image: SHAGUNLY_IMAGES.goalHome,
      },
    ],
  },
  engagement: {
    slug: 'engagement',
    title: 'Engagement',
    hindiSubtitle: 'सगाई / रोका समारोह',
    shortTag: 'Engagement & Roka',
    celebrationNoun: 'engagement',
    hasSecondHonoree: true,
    requireSecondHonoree: true,
    honoreeHeading: 'Engaged Couple',
    honoreeOneLabel: 'Partner One Full Name',
    honoreeOnePlaceholder: 'e.g. Rahul Malhotra',
    honoreeTwoLabel: 'Partner Two Full Name',
    honoreeTwoPlaceholder: 'e.g. Priya Sharma',
    dateLabel: 'Engagement Date',
    venueLabel: 'Engagement Venue',
    countdownSuffix: 'Until Engagement Day',
    storyKicker: 'Our Story',
    storyHeading: 'From First Hello to Saying Yes',
    milestonesHeading: 'Our Journey to the Ring',
    defaultHashtagPrefix: 'Engaged',
    defaultWelcomeNote:
      'We are thrilled to share our Roka & Engagement celebration with our nearest and dearest! Thank you for blessing the start of our forever.',
    defaultThankYouNote:
      'Thank you for joining us for our Ring Ceremony and filling this milestone with warmth and laughter.',
    defaultStoryExcerpt:
      'One heartfelt promise, two joyful families, and the beginning of our lifelong adventure together.',
    defaultFullStory:
      'What started as a simple conversation grew into years of friendship, shared dreams, and the happiest “yes” of our lives. We cannot wait to celebrate our engagement with you.',
    defaultCardTitle: 'Roka & Engagement Invitation',
    defaultCardHostLine:
      'Together with our families, we joyfully invite you to our Roka & Ring Ceremony.',
    defaultInvocation: '|| शुभ सगाई एवं रोका ||',
    defaultQrCaption: 'Explore Our Engagement Wishlist',
    defaultWhatsAppIntro:
      'With joyful hearts, we invite you to celebrate our Roka & Engagement ceremony with your blessings.',
    recommendedThemeId: 'floral-romance',
    eventPresets: [
      'Engagement',
      'Mehendi',
      'Sangeet',
      'Reception',
      'Custom event',
    ],
    starterEvents: [
      {
        title: 'Mehendi & High Tea',
        time: '1:00 PM Onwards',
        dressCode: 'Blush Pink & Mint Pastels',
        description: 'Intimate afternoon of henna, acoustic music, and family warmth.',
      },
      {
        title: 'Roka & Ring Ceremony Soirée',
        time: '7:00 PM Onwards',
        dressCode: 'Festive Indo-Western',
        description: 'Exchange of rings, family toasts, and celebratory dinner.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Pre-Wedding Portrait & Keepsake Album',
        category: 'Experiences',
        description:
          'Capturing our engagement chapter with an heirloom fine-art photography book.',
        coupleNote: 'Memories we will treasure for decades to come!',
        targetAmount: 75000,
        image: SHAGUNLY_IMAGES.heroWedding,
      },
      {
        title: 'Cozy Espresso Bar & Book Lounge',
        category: 'Home appliances',
        description:
          'Setting up our weekend coffee & reading corner as we plan our life ahead.',
        coupleNote: 'Come visit us for a warm cup of filter coffee anytime!',
        targetAmount: 65000,
        image: SHAGUNLY_IMAGES.goalCulinary,
      },
    ],
  },
  birthday: {
    slug: 'birthday',
    title: 'Birthday',
    hindiSubtitle: 'जन्मदिन उत्सव',
    shortTag: 'Birthday Celebration',
    celebrationNoun: 'birthday celebration',
    hasSecondHonoree: false,
    requireSecondHonoree: false,
    honoreeHeading: 'Birthday Celebrant',
    honoreeOneLabel: 'Celebrant Full Name',
    honoreeOnePlaceholder: 'e.g. Kavya Deshmukh',
    honoreeTwoLabel: 'Co-Host / Family Subtitle (Optional)',
    honoreeTwoPlaceholder: 'e.g. Hosted by Deshmukh Family (Optional)',
    dateLabel: 'Birthday Celebration Date',
    venueLabel: 'Party / Celebration Venue',
    countdownSuffix: 'Until Birthday Bash',
    storyKicker: 'Celebrating a Milestone Year',
    storyHeading: 'Moments, Memories & Wishes',
    milestonesHeading: 'Cherished Year Highlights',
    defaultHashtagPrefix: 'Celebrates',
    defaultWelcomeNote:
      'Your warmth, laughter, and presence at this birthday celebration mean the world to us. No boxed gifts needed—if you wish to bless a dream goal or send Shagun, explore our wishlist below.',
    defaultThankYouNote:
      'Thank you for making this birthday unforgettable with your heartfelt wishes and blessings.',
    defaultStoryExcerpt:
      'Another joyful chapter filled with gratitude, cherished friendships, and exciting new adventures.',
    defaultFullStory:
      'Celebrating life’s brightest milestones with the family and friends who make every year extraordinary.',
    defaultCardTitle: 'Birthday Celebration Invitation',
    defaultCardHostLine:
      'Join us for an evening of music, dinner, and joyful birthday celebrations.',
    defaultInvocation: '|| जन्मदिन शुभकामनाएँ ||',
    defaultQrCaption: 'Send Birthday Wishes & Shagun',
    defaultWhatsAppIntro:
      'You are warmly invited to join our birthday celebration! Tap below for event details, RSVP & birthday wishes.',
    recommendedThemeId: 'pastel-dreams',
    eventPresets: ['Custom event', 'Reception'],
    starterEvents: [
      {
        title: 'Birthday Dinner & Cake Toast',
        time: '7:30 PM Onwards',
        dressCode: 'Vibrant Festive Chic',
        description: 'Welcome cocktails, live music, cake cutting, and family dinner.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Signature Travel & Wellness Retreat',
        category: 'Experiences',
        description:
          'A celebratory holiday getaway to mark this special birthday milestone.',
        coupleNote: 'Thank you for gifting an unforgettable experience!',
        targetAmount: 85000,
        image: SHAGUNLY_IMAGES.goalHoneymoon,
      },
      {
        title: 'Studio Audio & Vinyl Listening Corner',
        category: 'Lifestyle & hobbies',
        description:
          'A curated turntable and speaker setup for relaxing weekend evenings.',
        coupleNote: 'Looking forward to hosting listening sessions with friends!',
        targetAmount: 55000,
        image: SHAGUNLY_IMAGES.goalHome,
      },
    ],
  },
  anniversary: {
    slug: 'anniversary',
    title: 'Anniversary',
    hindiSubtitle: 'विवाह वर्षगांठ',
    shortTag: 'Anniversary Jubilee',
    celebrationNoun: 'anniversary celebration',
    hasSecondHonoree: true,
    requireSecondHonoree: true,
    honoreeHeading: 'Celebrating Couple',
    honoreeOneLabel: 'Spouse One Full Name',
    honoreeOnePlaceholder: 'e.g. Vikram Mehta',
    honoreeTwoLabel: 'Spouse Two Full Name',
    honoreeTwoPlaceholder: 'e.g. Sunita Mehta',
    dateLabel: 'Anniversary Date',
    venueLabel: 'Celebration Venue',
    countdownSuffix: 'Until Jubilee Celebration',
    storyKicker: 'Years of Togetherness',
    storyHeading: 'Celebrating Our Shared Journey',
    milestonesHeading: 'Anniversary Milestones',
    defaultHashtagPrefix: 'Anniversary',
    defaultWelcomeNote:
      'As we celebrate another wonderful milestone year together, your presence and blessings are our greatest treasure.',
    defaultThankYouNote:
      'Thank you for walking beside us across the years and celebrating this joyful anniversary with our family.',
    defaultStoryExcerpt:
      'Decades of shared laughter, family warmth, and memories that grow richer with every passing year.',
    defaultFullStory:
      'From our earliest days building a home together to gathering our loved ones for this anniversary jubilee, every year has been a blessing.',
    defaultCardTitle: 'Anniversary Jubilee Invitation',
    defaultCardHostLine:
      'With gratitude and love, our family invites you to celebrate our Anniversary.',
    defaultInvocation: '|| शुभ विवाह वर्षगांठ ||',
    defaultQrCaption: 'Send Anniversary Blessings',
    defaultWhatsAppIntro:
      'With immense warmth, our family invites you to celebrate our Anniversary milestone together.',
    recommendedThemeId: 'champagne-luxury',
    eventPresets: ['Reception', 'Custom event'],
    starterEvents: [
      {
        title: 'Vow Renewal & Family Dinner',
        time: '7:00 PM Onwards',
        dressCode: 'Champagne Gold & Classic Silk',
        description: 'Blessing ceremony, family toast, live ghazals, and celebratory dinner.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Golden Heritage Family Holiday Fund',
        category: 'International travel',
        description:
          'A celebratory multi-generation family trip to celebrate years of togetherness.',
        coupleNote: 'Creating fresh memories with children and loved ones!',
        targetAmount: 160000,
        image: SHAGUNLY_IMAGES.goalHoneymoon,
      },
      {
        title: 'Heirloom Silver & Dining Collection',
        category: 'Kitchen & dining',
        description:
          'Timeless artisanal tableware for welcoming three generations at Sunday lunch.',
        coupleNote: 'Our home doors are always open for family feasts!',
        targetAmount: 70000,
        image: SHAGUNLY_IMAGES.goalCulinary,
      },
    ],
  },
  housewarming: {
    slug: 'housewarming',
    title: 'Housewarming / Griha Pravesh',
    hindiSubtitle: 'गृह प्रवेश समारोह',
    shortTag: 'Griha Pravesh',
    celebrationNoun: 'Griha Pravesh',
    hasSecondHonoree: true,
    requireSecondHonoree: false,
    honoreeHeading: 'Homeowners & Hosts',
    honoreeOneLabel: 'Primary Host / Homeowner Name',
    honoreeOnePlaceholder: 'e.g. Aman Gill',
    honoreeTwoLabel: 'Co-Host / Spouse Name (Optional)',
    honoreeTwoPlaceholder: 'e.g. Riya Sen',
    dateLabel: 'Griha Pravesh Muhurat Date',
    venueLabel: 'New Home Address / Venue',
    countdownSuffix: 'Until Griha Pravesh',
    storyKicker: 'Our New Home Story',
    storyHeading: 'Stepping Into Our New Sanctuary',
    milestonesHeading: 'Journey to Our New Home',
    defaultHashtagPrefix: 'NewHome',
    defaultWelcomeNote:
      'With grateful hearts, we invite you to bless our new home at our Griha Pravesh & Vastu Puja! Your warmth and good wishes fill every corner of this house.',
    defaultThankYouNote:
      'Thank you for stepping across our threshold with blessings, laughter, and thoughtful contributions towards setting up our home.',
    defaultStoryExcerpt:
      'From blueprint sketches and key-handover morning to opening our doors to the family and friends who inspire us.',
    defaultFullStory:
      'Building a home is really about the people we invite inside. We cannot wait to welcome you for auspicious morning prayers, warm chai on the terrace, and a joyful feast together.',
    defaultCardTitle: 'Griha Pravesh & Housewarming Card',
    defaultCardHostLine:
      'With joyous hearts, we invite you to grace our auspicious Griha Pravesh ceremony.',
    defaultInvocation: '|| श्री गणेशाय नमः · शुभ गृह प्रवेश ||',
    defaultQrCaption: 'Explore Our New Home Wishlist',
    defaultWhatsAppIntro:
      'With warm blessings, we invite you to our Griha Pravesh ceremony at our new home!',
    recommendedThemeId: 'elegant-sage',
    eventPresets: ['Custom event', 'Reception'],
    starterEvents: [
      {
        title: 'Vastu Shanti & Ganesh Puja',
        time: '9:30 AM Onwards',
        dressCode: 'Traditional Festive Pastels',
        description: 'Auspicious morning prayers, Kalash entry, and prasad distribution.',
      },
      {
        title: 'Griha Pravesh & Family Feast',
        time: '1:00 PM Onwards',
        dressCode: 'Smart Ethnic Casual',
        description: 'Open-house tour, terrace chai, and celebratory lunch with loved ones.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Solid Teak Dining & Living Sanctuary',
        category: 'Home furniture',
        description:
          'Handcrafted dining table and welcoming living-room seating for family gatherings.',
        coupleNote: 'Cannot wait to host you around our new dining table!',
        targetAmount: 140000,
        image: SHAGUNLY_IMAGES.goalHome,
      },
      {
        title: 'Artisanal Kitchen & Espresso Station',
        category: 'Home appliances',
        description:
          'Smart kitchen essentials and morning espresso bar for warm Sunday breakfasts.',
        coupleNote: 'First round of chai and coffee is always on us!',
        targetAmount: 65000,
        image: SHAGUNLY_IMAGES.goalCulinary,
      },
    ],
  },
  naming_ceremony: {
    slug: 'naming_ceremony',
    title: 'Naming ceremony',
    hindiSubtitle: 'नामकरण संस्कार',
    shortTag: 'Naamkaran Sanskar',
    celebrationNoun: 'Naming ceremony',
    hasSecondHonoree: true,
    requireSecondHonoree: false,
    honoreeHeading: 'Little Blessing & Parents',
    honoreeOneLabel: 'Baby & Parents / Primary Host Name',
    honoreeOnePlaceholder: 'e.g. Baby Aarush (Parents: Rohan & Neha)',
    honoreeTwoLabel: 'Co-Host / Parent Name (Optional)',
    honoreeTwoPlaceholder: 'e.g. Proudly Hosted by Kulkarni Family',
    dateLabel: 'Naamkaran Date',
    venueLabel: 'Ceremony Venue',
    countdownSuffix: 'Until Naamkaran',
    storyKicker: 'Welcome Little Miracle',
    storyHeading: 'Blessing Our Little One’s Name',
    milestonesHeading: 'First Milestones & Moments',
    defaultHashtagPrefix: 'Blessing',
    defaultWelcomeNote:
      'Our tiny bundle of joy has arrived, and it is time to celebrate the auspicious Naamkaran Sanskar! Come shower your blessings and help us nurture little dreams.',
    defaultThankYouNote:
      'Thank you for blessing our little one with so much warmth, love, and thoughtful wishes.',
    defaultStoryExcerpt:
      'Tiny footprints, endless wonder, and a meaningful name blessed by grandparents and loved ones.',
    defaultFullStory:
      'Every heartbeat in our home feels brighter since our little one arrived. Join us for traditional Naamkaran rituals, cradle songs, and joyful family lunch.',
    defaultCardTitle: 'Naamkaran Sanskar Invitation',
    defaultCardHostLine:
      'With joyous hearts, we invite you to bless our baby at the Naming Ceremony.',
    defaultInvocation: '|| शुभ नामकरण संस्कार ||',
    defaultQrCaption: 'Bless Our Little One’s Wishlist',
    defaultWhatsAppIntro:
      'With immense joy, we invite you to our baby’s Naamkaran (Naming Ceremony) to shower your blessings!',
    recommendedThemeId: 'pastel-dreams',
    eventPresets: ['Custom event', 'Reception'],
    starterEvents: [
      {
        title: 'Naamkaran Puja & Cradle Ritual',
        time: '11:00 AM Onwards',
        dressCode: 'Soft Ivory, Mint & Marigold',
        description: 'Traditional naming whispers, cradle blessings, and celebratory lunch.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Nursery Crib, Rocker & Reading Corner',
        category: 'Home furniture',
        description:
          'Organic solid-wood baby nursery setup and bedtime storybook shelf.',
        coupleNote: 'Growing with your warm blessings every day!',
        targetAmount: 75000,
        image: SHAGUNLY_IMAGES.goalHome,
      },
      {
        title: 'Future Education & Milestone Savings',
        category: 'Future savings',
        description:
          'A dedicated long-term blessing fund for our child’s early learning and adventures.',
        coupleNote: 'Every rupee goes directly into our baby’s future nest egg.',
        targetAmount: 150000,
        image: SHAGUNLY_IMAGES.themePalace,
      },
    ],
  },
  baby_shower: {
    slug: 'baby_shower',
    title: 'Baby shower',
    hindiSubtitle: 'गोद भराई समारोह',
    shortTag: 'Godh Bharai & Baby Shower',
    celebrationNoun: 'Godh Bharai / Baby Shower',
    hasSecondHonoree: true,
    requireSecondHonoree: false,
    honoreeHeading: 'Parents-to-Be',
    honoreeOneLabel: 'Mother-to-Be / Primary Host Name',
    honoreeOnePlaceholder: 'e.g. Niharika Verma',
    honoreeTwoLabel: 'Partner / Co-Host Name (Optional)',
    honoreeTwoPlaceholder: 'e.g. Siddharth Verma',
    dateLabel: 'Baby Shower Date',
    venueLabel: 'Celebration Venue',
    countdownSuffix: 'Until Godh Bharai',
    storyKicker: 'A New Chapter Awaits',
    storyHeading: 'Celebrating Our Soon-to-Arrive Little One',
    milestonesHeading: 'Parenthood Journey Moments',
    defaultHashtagPrefix: 'BabyShower',
    defaultWelcomeNote:
      'As we prepare to welcome our little miracle, we invite you to celebrate our Godh Bharai / Baby Shower with traditional blessings, games, and warm high tea.',
    defaultThankYouNote:
      'Thank you for wrapping our growing family in love, laughter, and generous blessings.',
    defaultStoryExcerpt:
      'Counting down the days until tiny hands hold our fingers for the very first time.',
    defaultFullStory:
      'Surrounded by the warmth of mothers, aunts, friends, and family elders, we are celebrating this sweet anticipation together.',
    defaultCardTitle: 'Godh Bharai & Baby Shower Card',
    defaultCardHostLine:
      'With joyous anticipation, we invite you to bless the parents-to-be at our Baby Shower.',
    defaultInvocation: '|| शुभ गोद भराई समारोह ||',
    defaultQrCaption: 'Explore Our Baby Nursery Wishlist',
    defaultWhatsAppIntro:
      'Join us for our Godh Bharai / Baby Shower celebration! Tap below for ceremony timings & baby registry.',
    recommendedThemeId: 'pastel-dreams',
    eventPresets: ['Custom event', 'Reception'],
    starterEvents: [
      {
        title: 'Godh Bharai Ritual & Floral High Tea',
        time: '4:00 PM Onwards',
        dressCode: 'Pastel Yellow, Peach & Mint',
        description: 'Traditional blessings, fun family games, sweets, and dinner.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Baby Travel System & Nursery Essentials',
        category: 'First home',
        description:
          'Safe ergonomic stroller, bassinet, and organic cotton baby essentials.',
        coupleNote: 'Avoiding duplicate baby gear so we pick the safest essentials!',
        targetAmount: 80000,
        image: SHAGUNLY_IMAGES.goalHome,
      },
      {
        title: 'Maternity & Newborn Keepsake Studio',
        category: 'Experiences',
        description:
          'Professional family newborn portrait session to remember these fleeting weeks.',
        coupleNote: 'Thank you for gifting timeless memories!',
        targetAmount: 40000,
        image: SHAGUNLY_IMAGES.heroWedding,
      },
    ],
  },
  farewell: {
    slug: 'farewell',
    title: 'Farewell',
    hindiSubtitle: 'विदाई एवं शुभकामना समारोह',
    shortTag: 'Farewell Tribute',
    celebrationNoun: 'farewell gathering',
    hasSecondHonoree: false,
    requireSecondHonoree: false,
    honoreeHeading: 'Guest of Honour',
    honoreeOneLabel: 'Honoree Full Name',
    honoreeOnePlaceholder: 'e.g. Arjun Nair',
    honoreeTwoLabel: 'Team / Host Subtitle (Optional)',
    honoreeTwoPlaceholder: 'e.g. Hosted by Bengaluru Studio Team',
    dateLabel: 'Farewell Gathering Date',
    venueLabel: 'Gathering Venue',
    countdownSuffix: 'Until Farewell Evening',
    storyKicker: 'Gratitude & Best Wishes',
    storyHeading: 'Honouring Shared Memories & New Horizons',
    milestonesHeading: 'Memorable Highlights Together',
    defaultHashtagPrefix: 'BonVoyage',
    defaultWelcomeNote:
      'Join us as we celebrate shared memories, toast new adventures ahead, and pool our collective farewell gift with 0% deductions.',
    defaultThankYouNote:
      'Thank you for every unforgettable memory and heartfelt farewell wish—distance will never fade this bond.',
    defaultStoryExcerpt:
      'From late-night projects and team triumphs to cheering you on in your exciting next chapter.',
    defaultFullStory:
      'Before new horizons call, let us gather one evening to share stories, sign the digital keepsake wall, and send off our dear friend with warm Shagun.',
    defaultCardTitle: 'Farewell Gathering Invitation',
    defaultCardHostLine:
      'Join us to celebrate cherished memories and wish every success ahead.',
    defaultInvocation: '|| हार्दिक शुभकामनाएँ एवं विदाई ||',
    defaultQrCaption: 'Contribute to Group Farewell Gift',
    defaultWhatsAppIntro:
      'Join us for our Farewell Tribute! Sign the guestbook and contribute to the collective farewell gift (0% fee).',
    recommendedThemeId: 'modern-minimal',
    eventPresets: ['Custom event', 'Reception'],
    starterEvents: [
      {
        title: 'Memory Wall & Farewell Dinner',
        time: '7:00 PM Onwards',
        dressCode: 'Smart Evening Casual',
        description: 'Tributes, photo slideshow, group gift presentation, and dinner.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Collective Farewell Travel & Watch Fund',
        category: 'Experiences',
        description:
          'A unified farewell keepsake from colleagues and friends instead of scattered small gifts.',
        coupleNote: 'Every note on the blessings wall means the world!',
        targetAmount: 60000,
        image: SHAGUNLY_IMAGES.goalHoneymoon,
      },
    ],
  },
  graduation: {
    slug: 'graduation',
    title: 'Graduation',
    hindiSubtitle: 'दीक्षांत समारोह',
    shortTag: 'Graduation Milestone',
    celebrationNoun: 'graduation celebration',
    hasSecondHonoree: false,
    requireSecondHonoree: false,
    honoreeHeading: 'Graduate',
    honoreeOneLabel: 'Graduate Full Name',
    honoreeOnePlaceholder: 'e.g. Ishaan Kulkarni',
    honoreeTwoLabel: 'Degree / Family Subtitle (Optional)',
    honoreeTwoPlaceholder: 'e.g. Class of 2027 · Hosted by Parents',
    dateLabel: 'Graduation Party Date',
    venueLabel: 'Celebration Venue',
    countdownSuffix: 'Until Graduation Party',
    storyKicker: 'Academic Milestone',
    storyHeading: 'Hard Work, Dedication & New Horizons',
    milestonesHeading: 'Academic & Campus Journey',
    defaultHashtagPrefix: 'Grad2027',
    defaultWelcomeNote:
      'After years of dedication, late-night research, and dreams pursued—help us celebrate this graduation milestone and launch the next career chapter!',
    defaultThankYouNote:
      'Thank you for cheering this academic journey every step of the way and blessing the road ahead.',
    defaultStoryExcerpt:
      'Tassels turned, degrees earned, and gratitude for every mentor and family member who stood behind this dream.',
    defaultFullStory:
      'Celebrate with our family as we mark convocation day and look ahead to new career and travel adventures.',
    defaultCardTitle: 'Graduation Celebration Card',
    defaultCardHostLine:
      'With immense pride, our family invites you to celebrate this Graduation milestone.',
    defaultInvocation: '|| विद्या ददाति विनयम् · शुभ दीक्षांत ||',
    defaultQrCaption: 'Support Next-Chapter Graduation Wishlist',
    defaultWhatsAppIntro:
      'With pride and joy, we invite you to celebrate our Graduation milestone!',
    recommendedThemeId: 'royal-sapphire',
    eventPresets: ['Custom event', 'Reception'],
    starterEvents: [
      {
        title: 'Convocation Celebration Dinner',
        time: '7:30 PM Onwards',
        dressCode: 'Sapphire Blue & Crisp Ivory',
        description: 'Family celebration, toasts, and celebratory dinner.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'First Apartment Setup & Work Desk',
        category: 'Home furniture',
        description:
          'Ergonomic workstation and relocation setup for starting the new role.',
        coupleNote: 'Thank you for helping launch this exciting next chapter!',
        targetAmount: 90000,
        image: SHAGUNLY_IMAGES.goalHome,
      },
      {
        title: 'Post-Graduation Backpacking Trip',
        category: 'International travel',
        description:
          'A celebratory exploration trip before starting full-time work.',
        coupleNote: 'Memories before the 9-to-5 begins!',
        targetAmount: 100000,
        image: SHAGUNLY_IMAGES.goalHoneymoon,
      },
    ],
  },
  retirement: {
    slug: 'retirement',
    title: 'Retirement',
    hindiSubtitle: 'सेवानिवृत्ति सम्मान समारोह',
    shortTag: 'Retirement Honour',
    celebrationNoun: 'retirement celebration',
    hasSecondHonoree: false,
    requireSecondHonoree: false,
    honoreeHeading: 'Honoree',
    honoreeOneLabel: 'Honoree Full Name',
    honoreeOnePlaceholder: 'e.g. Shri Rameshwar Joshi',
    honoreeTwoLabel: 'Host Family / Organisation (Optional)',
    honoreeTwoPlaceholder: 'e.g. Hosted by Joshi Family & Colleagues',
    dateLabel: 'Honour Evening Date',
    venueLabel: 'Celebration Venue',
    countdownSuffix: 'Until Retirement Honour',
    storyKicker: 'Celebrating a Lifetime of Service',
    storyHeading: 'Decades of Integrity, Mentorship & Grace',
    milestonesHeading: 'Career & Life Milestones',
    defaultHashtagPrefix: 'Honouring',
    defaultWelcomeNote:
      'After decades of dedicated service and inspiring mentorship, join our family and friends as we celebrate a joyful transition into golden retirement years.',
    defaultThankYouNote:
      'Thank you for honouring a lifetime of hard work with your presence, stories, and heartfelt wishes.',
    defaultStoryExcerpt:
      'A career built on wisdom and kindness—now welcoming unhurried mornings, travel, and family joys.',
    defaultFullStory:
      'Colleagues, childhood friends, and extended family gather to honour decades of service and celebrate the dream hobbies ahead.',
    defaultCardTitle: 'Retirement Honour Invitation',
    defaultCardHostLine:
      'With pride and gratitude, we invite you to honour a distinguished career and retirement.',
    defaultInvocation: '|| सम्मान एवं शुभकामना समारोह ||',
    defaultQrCaption: 'Contribute to Retirement Dream Fund',
    defaultWhatsAppIntro:
      'We warmly invite you to our Retirement Honour Celebration to share stories and blessings.',
    recommendedThemeId: 'indian-heritage',
    eventPresets: ['Reception', 'Custom event'],
    starterEvents: [
      {
        title: 'Felicitation Evening & Dinner',
        time: '6:30 PM Onwards',
        dressCode: 'Heritage Silk & Classic Formals',
        description: 'Tributes from colleagues, shawl felicitation, and family dinner.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'All-India Heritage Pilgrimage & Hill Retreat',
        category: 'Experiences',
        description:
          'Unhurried heritage train & mountain wellness journeys long dreamed of.',
        coupleNote: 'Finally all the time in the world to travel slowly!',
        targetAmount: 140000,
        image: SHAGUNLY_IMAGES.goalHoneymoon,
      },
      {
        title: 'Terrace Greenhouse & Gardening Studio',
        category: 'Home furniture',
        description:
          'Heirloom planters, teak bench, and botanical tools for peaceful mornings.',
        coupleNote: 'Come over for garden tea anytime!',
        targetAmount: 55000,
        image: SHAGUNLY_IMAGES.goalHome,
      },
    ],
  },
  business_inauguration: {
    slug: 'business_inauguration',
    title: 'Business inauguration',
    hindiSubtitle: 'शुभ व्यवसाय उद्घाटन',
    shortTag: 'Grand Opening',
    celebrationNoun: 'inauguration',
    hasSecondHonoree: true,
    requireSecondHonoree: false,
    honoreeHeading: 'Founders & Venture',
    honoreeOneLabel: 'Founder / Venture Name',
    honoreeOnePlaceholder: 'e.g. Aarambh Artisanal Studio',
    honoreeTwoLabel: 'Co-Founder / Partner Name (Optional)',
    honoreeTwoPlaceholder: 'e.g. Meera & Devansh Associates',
    dateLabel: 'Inauguration Muhurat Date',
    venueLabel: 'Studio / Office Address',
    countdownSuffix: 'Until Grand Opening',
    storyKicker: 'New Venture Launch',
    storyHeading: 'Our Vision & Auspicious Beginning',
    milestonesHeading: 'From Idea to Opening Day',
    defaultHashtagPrefix: 'Launch',
    defaultWelcomeNote:
      'With gratitude and excitement, we invite our well-wishers, family, and partners to the auspicious Muhurat Puja and Grand Inauguration of our new venture.',
    defaultThankYouNote:
      'Thank you for blessing our new enterprise on opening day—your encouragement fuels every step ahead.',
    defaultStoryExcerpt:
      'Months of craft, vision, and perseverance culminate in opening our doors with traditional Ganesh Vandana.',
    defaultFullStory:
      'From sketches on a studio table to welcoming our very first visitors, we are honoured to share opening day with everyone who believed in us.',
    defaultCardTitle: 'Grand Inauguration Invitation',
    defaultCardHostLine:
      'With grateful hearts, we invite you to our Shubh Muhurat Puja & Business Inauguration.',
    defaultInvocation: '|| श्री गणेशाय नमः · शुभ आरंभ ||',
    defaultQrCaption: 'Scan for Venue, Schedule & Wishes',
    defaultWhatsAppIntro:
      'You are cordially invited to the auspicious Shubh Muhurat Puja & Inauguration of our new venture!',
    recommendedThemeId: 'timeless-ivory',
    eventPresets: ['Custom event', 'Reception'],
    starterEvents: [
      {
        title: 'Shubh Muhurat Puja & Ribbon Cutting',
        time: '10:30 AM Onwards',
        dressCode: 'Smart Indian Formals',
        description: 'Ganesh Puja, studio walkthrough, and festive refreshments.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Visitor Hospitality Lounge & Espresso Counter',
        category: 'Home appliances',
        description:
          'Welcoming client & guest coffee station for our new studio space.',
        coupleNote: 'Drop by for coffee whenever you are in the neighbourhood!',
        targetAmount: 75000,
        image: SHAGUNLY_IMAGES.goalCulinary,
      },
    ],
  },
  religious_celebration: {
    slug: 'religious_celebration',
    title: 'Religious celebrations',
    hindiSubtitle: 'धार्मिक एवं मांगलिक उत्सव',
    shortTag: 'Sacred Puja & Mahotsav',
    celebrationNoun: 'sacred celebration',
    hasSecondHonoree: true,
    requireSecondHonoree: false,
    honoreeHeading: 'Yajman / Host Family',
    honoreeOneLabel: 'Host / Family Name',
    honoreeOnePlaceholder: 'e.g. Sharma Parivar',
    honoreeTwoLabel: 'Co-Host / Ceremony Subtitle (Optional)',
    honoreeTwoPlaceholder: 'e.g. Satyanarayan Katha & Bhajan Sandhya',
    dateLabel: 'Auspicious Puja Date',
    venueLabel: 'Puja / Temple / Home Venue',
    countdownSuffix: 'Until Auspicious Puja',
    storyKicker: 'Faith, Devotion & Togetherness',
    storyHeading: 'Invitation for Sacred Prayers & Prasad',
    milestonesHeading: 'Ceremonial Schedule Highlights',
    defaultHashtagPrefix: 'Utsav',
    defaultWelcomeNote:
      'With folded hands and devotion, our family warmly invites you to join us for sacred prayers, bhajan sandhya, and community prasad.',
    defaultThankYouNote:
      'Thank you for gracing our sacred puja with your devotion, blessings, and family warmth.',
    defaultStoryExcerpt:
      'Gathering elders, children, and loved ones in prayer, gratitude, and sacred festive hospitality.',
    defaultFullStory:
      'In the spirit of Indian spiritual hospitality, we welcome all guests to partake in morning Sankalp, soulful bhajans, and Bhojan Prasad.',
    defaultCardTitle: 'Sacred Puja & Utsav Invitation',
    defaultCardHostLine:
      'With devotion and warmth, our family invites you for sacred prayers and prasad.',
    defaultInvocation: '|| ॐ श्री गणेशाय नमः ||',
    defaultQrCaption: 'Schedule, Venue & Sacred Seva',
    defaultWhatsAppIntro:
      'Jai Shri Krishna / Namaste! Our family cordially invites you to our sacred Puja & Prasad gathering.',
    recommendedThemeId: 'traditional-celebration',
    eventPresets: ['Custom event'],
    starterEvents: [
      {
        title: 'Morning Sankalp Puja & Katha',
        time: '9:00 AM Onwards',
        dressCode: 'Traditional Indian Ethnic',
        description: 'Sacred chanting, Aarti, and Maha Prasad Bhojan.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Annadaan & Community Prasad Seva',
        category: 'Charity & seva',
        description:
          'Optional auspicious contributions towards feeding local families and temple seva.',
        coupleNote: 'May blessings multiply across every home.',
        targetAmount: 51000,
        image: SHAGUNLY_IMAGES.themePalace,
      },
    ],
  },
  custom_celebration: {
    slug: 'custom_celebration',
    title: 'Custom celebration',
    hindiSubtitle: 'विशेष पारिवारिक उत्सव',
    shortTag: 'Special Celebration',
    celebrationNoun: 'celebration',
    hasSecondHonoree: true,
    requireSecondHonoree: false,
    honoreeHeading: 'Celebration Hosts',
    honoreeOneLabel: 'Primary Host / Honoree Name',
    honoreeOnePlaceholder: 'e.g. Kapoor Parivar',
    honoreeTwoLabel: 'Co-Host / Subtitle (Optional)',
    honoreeTwoPlaceholder: 'e.g. Family Reunion 2027',
    dateLabel: 'Celebration Date',
    venueLabel: 'Celebration Venue',
    countdownSuffix: 'Until Celebration',
    storyKicker: 'Our Celebration Story',
    storyHeading: 'Why We Are Gathering Together',
    milestonesHeading: 'Special Highlights',
    defaultHashtagPrefix: 'Celebrate',
    defaultWelcomeNote:
      'We are bringing our favourite people together for a special celebration! Explore our schedule, share your wishes, and bless our curated wishlist if you wish.',
    defaultThankYouNote:
      'Thank you for being part of this cherished celebration and sharing your warmth with us.',
    defaultStoryExcerpt:
      'Every milestone worth remembering becomes brighter when celebrated with the people we love.',
    defaultFullStory:
      'Designed around your unique tradition or family occasion—complete with digital invitations, RSVP tracking, guestbook, and 0% commission Direct UPI.',
    defaultCardTitle: 'Special Celebration Invitation',
    defaultCardHostLine:
      'With warm hearts, we joyfully invite you to celebrate this special occasion with us.',
    defaultInvocation: '|| शुभ मंगल उत्सव ||',
    defaultQrCaption: 'Scan or visit our celebration website',
    defaultWhatsAppIntro:
      'You are warmly invited to our special celebration! Tap below for schedule, RSVP & blessings.',
    recommendedThemeId: 'royal-heritage',
    eventPresets: ['Custom event', 'Reception', 'Engagement'],
    starterEvents: [
      {
        title: 'Main Celebration Gathering',
        time: '6:30 PM Onwards',
        dressCode: 'Festive Indian or Smart Evening',
        description: 'Welcome refreshments, celebration highlights, and family dinner.',
      },
    ],
    starterWishlistGoals: [
      {
        title: 'Shared Family Memory & Experience Fund',
        category: 'Experiences',
        description:
          'A flexible celebration wishlist goal curated by our family.',
        coupleNote: 'Thank you for celebrating with us!',
        targetAmount: 100000,
        image: SHAGUNLY_IMAGES.goalHome,
      },
    ],
  },
};

export function getCelebrationProfile(
  category?: CelebrationCategorySlug | string | null
): CelebrationProfile {
  const canonical = normalizeCelebrationCategorySlug(category);
  return CELEBRATION_PROFILES[canonical] || CELEBRATION_PROFILES.wedding;
}

export function formatHonoreeDisplayNames(
  partnerOne: string,
  partnerTwo: string,
  category?: CelebrationCategorySlug | string | null
): string {
  const profile = getCelebrationProfile(category);
  const p1 = (partnerOne || '').trim();
  const p2 = (partnerTwo || '').trim();
  if (!p1 && !p2) return profile.title;
  if (!p2 || p2.toLowerCase() === 'family' || p2.toLowerCase() === 'none') {
    return p1;
  }
  if (!profile.hasSecondHonoree) {
    return p1;
  }
  const s1 = p1.split(/\s+/)[0] || p1;
  const s2 = p2.split(/\s+/)[0] || p2;
  return `${s1} & ${s2}`;
}

export function buildStarterWishlistFromProfile(
  profile: CelebrationProfile,
  timestampSeed = Date.now()
): WishlistGoal[] {
  return profile.starterWishlistGoals.map((goal, idx) => ({
    id: `goal_${profile.slug}_${timestampSeed}_${idx}`,
    title: goal.title,
    category: goal.category,
    description: goal.description,
    coupleNote: goal.coupleNote,
    targetAmount: goal.targetAmount,
    raisedAmount: 0,
    contributorsCount: 0,
    image: goal.image,
    suggestedAmounts: [501, 1001, 2101, 5001],
    isActive: true,
    orderIndex: idx,
  }));
}
