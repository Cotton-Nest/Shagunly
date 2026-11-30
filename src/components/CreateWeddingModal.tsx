import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Globe,
  Lock,
  EyeOff,
  Save,
  Clock,
  AlertCircle,
  ExternalLink,
  LayoutDashboard,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Upload,
  Monitor,
  Smartphone,
  Calendar,
  MapPin,
  Gift,
  BookOpen,
  Images,
  MailCheck,
  MessageSquareHeart,
  Camera,
  QrCode,
  HeartHandshake,
  Palette,
  SlidersHorizontal,
  Edit3,
  Users,
} from 'lucide-react';
import {
  DemoWeddingData,
  SHAGUNLY_IMAGES,
  WishlistGoal,
  WISHLIST_CATEGORIES,
  WebsiteVisibilityType,
  CoverLayoutStyle,
  FontPairingStyle,
  WebsiteLayoutStyleId,
  CoverImageTransform,
  WeddingEventItem,
  formatInr,
  resolveWeddingTheme,
} from '../data/shagunlyData';
import {
  CELEBRATION_CATEGORIES,
  CelebrationCategorySlug,
} from '../data/membershipArchitecture';
import {
  getCelebrationProfile,
  formatHonoreeDisplayNames,
  buildStarterWishlistFromProfile,
} from '../data/celebrationProfiles';
import {
  ALL_WEBSITE_THEMES,
  WEBSITE_COVER_LAYOUTS,
  WEBSITE_FONT_PAIRINGS,
  WEBSITE_ANIMATIONS,
  type WebsiteAnimationId,
  type WebsiteThemeExtendedSpec,
} from '../data/websiteThemes';
import { WEBSITE_LAYOUT_OPTIONS } from '../utils/websiteStudioEngine';
import {
  CURATED_STUDIO_GALLERY_ASSETS,
  uploadStudioImage,
  isSafeStudioMediaUrl,
} from '../services/cloudinary';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import {
  generateSlugFromPartnerNames,
  getDynamicWeddingUrl,
  getDynamicCelebrationUrl,
  normalizeCoupleSlug,
} from '../utils/slugEngine';
import { OptimizedPicture } from './OptimizedPicture';
import { UpgradeToPublishModal } from './UpgradeToPublishModal';

interface CreateWeddingViewProps {
  demoData: DemoWeddingData;
  initialCategory?: CelebrationCategorySlug;
  onUpdateDemoWedding?: (updated: Partial<DemoWeddingData>) => void;
  onAddCustomGoal?: (goal: WishlistGoal) => void;
  onViewLiveDemo: (slug?: string) => void;
  onOpenDashboard?: () => void;
}

interface ColorPalettePreset {
  id: string;
  label: string;
  primaryColor: string;
  accentColor: string;
  canvasBg: string;
}

const SUGGESTED_COLOUR_PALETTES: ColorPalettePreset[] = [
  {
    id: 'royal-crimson-gold',
    label: 'Crimson & 24K Zari',
    primaryColor: '#9E1B32',
    accentColor: '#D99B26',
    canvasBg: '#FFF6EB',
  },
  {
    id: 'sandalwood-ivory',
    label: 'Sandalwood & Brass',
    primaryColor: '#782F40',
    accentColor: '#B89A5E',
    canvasBg: '#FAF7F2',
  },
  {
    id: 'marigold-terracotta',
    label: 'Marigold & Terracotta',
    primaryColor: '#B45309',
    accentColor: '#F59E0B',
    canvasBg: '#FFFBEB',
  },
  {
    id: 'emerald-champagne',
    label: 'Emerald & Champagne',
    primaryColor: '#065F46',
    accentColor: '#C59B43',
    canvasBg: '#F4F9F6',
  },
  {
    id: 'sapphire-silver',
    label: 'Sangeet Sapphire',
    primaryColor: '#1E3A8A',
    accentColor: '#E5B84B',
    canvasBg: '#F5F7FC',
  },
  {
    id: 'rose-blush',
    label: 'Rosewater & Pearl',
    primaryColor: '#9D174D',
    accentColor: '#D4A373',
    canvasBg: '#FFF5F7',
  },
];

const DEFAULT_HERO_TRANSFORM: CoverImageTransform = {
  aspectRatio: '16:9',
  focalPoint: 'center',
  zoomPct: 100,
  overlayOpacityPct: 28,
};

const WIZARD_DRAFT_STORAGE_KEY = 'shagunly_onboarding_wizard_draft_v3';

const buildEventsFromProfile = (
  categorySlug: CelebrationCategorySlug,
  displayDate: string,
  venueName: string
): WeddingEventItem[] => {
  const prof = getCelebrationProfile(categorySlug);
  return prof.starterEvents.map((ev, idx) => ({
    id: `wiz_evt_${categorySlug}_${idx + 1}`,
    title: ev.title,
    date: displayDate,
    time: ev.time,
    venue: venueName,
    dressCode: ev.dressCode,
    description: ev.description,
  }));
};

export const CreateWeddingView: React.FC<CreateWeddingViewProps> = ({
  initialCategory,
  onViewLiveDemo,
  onOpenDashboard,
}) => {
  const { user, loginDemoCouple } = useAuth();
  const {
    weddings,
    activeAccountUsageSummary,
    checkSlugAvailability,
    createOrRegisterCoupleTenant,
    publishWeddingChanges,
    setActiveWeddingById,
  } = useTenant();

  const [upgradePublishTarget, setUpgradePublishTarget] = useState<DemoWeddingData | null>(null);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);

  const initialCatSlug: CelebrationCategorySlug = initialCategory || 'wedding';
  const initialProfile = getCelebrationProfile(initialCatSlug);
  const initialThemeSpec =
    ALL_WEBSITE_THEMES.find((t) => t.id === initialProfile.recommendedThemeId) || ALL_WEBSITE_THEMES[0];

  // Clean 6-step Wizard State (Starts directly inside Step 1)
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [showWorkspaceSwitcher, setShowWorkspaceSwitcher] = useState<boolean>(false);

  // Step 1: Celebration Details
  const [celebrationCategory, setCelebrationCategory] = useState<CelebrationCategorySlug>(initialCatSlug);
  const [email, setEmail] = useState<string>('kabir.meera@demo.shagunly.in');
  const [partnerOne, setPartnerOne] = useState<string>(
    initialProfile.slug === 'wedding'
      ? 'Kabir Oberoi'
      : initialProfile.honoreeOnePlaceholder.replace(/^e\.g\.\s*/i, '')
  );
  const [partnerTwo, setPartnerTwo] = useState<string>(
    initialProfile.slug === 'wedding'
      ? 'Meera Rathore'
      : initialProfile.requireSecondHonoree
      ? initialProfile.honoreeTwoPlaceholder.replace(/^e\.g\.\s*/i, '')
      : ''
  );
  const [weddingDate, setWeddingDate] = useState<string>('18 December 2027');
  const [weddingDateIso, setWeddingDateIso] = useState<string>('2027-12-18');
  const [city, setCity] = useState<string>('Jodhpur, Rajasthan');
  const [customSlug, setCustomSlug] = useState<string>(() =>
    generateSlugFromPartnerNames(
      initialProfile.slug === 'wedding'
        ? 'Kabir Oberoi'
        : initialProfile.honoreeOnePlaceholder.replace(/^e\.g\.\s*/i, ''),
      initialProfile.slug === 'wedding'
        ? 'Meera Rathore'
        : initialProfile.requireSecondHonoree
        ? initialProfile.honoreeTwoPlaceholder.replace(/^e\.g\.\s*/i, '')
        : ''
    )
  );
  const [slugTouchedManually, setSlugTouchedManually] = useState<boolean>(false);

  // Step 2: Choose Your Theme
  const [selectedThemeId, setSelectedThemeId] = useState<string>(initialThemeSpec.id);
  const [themeFilter, setThemeFilter] = useState<'all' | 'standard' | 'premium' | 'exclusive'>('all');
  const [primaryColor, setPrimaryColor] = useState<string>(initialThemeSpec.primaryColor);
  const [accentColor, setAccentColor] = useState<string>(initialThemeSpec.accentColor);
  const [canvasBg, setCanvasBg] = useState<string>(initialThemeSpec.canvasBg);
  const [websiteLayout, setWebsiteLayout] = useState<WebsiteLayoutStyleId>('premium-tab-grid');

  // Step 3: Personalise Your Website
  const [heroImage, setHeroImage] = useState<string>(SHAGUNLY_IMAGES.heroWedding);
  const [coupleImage, setCoupleImage] = useState<string>(SHAGUNLY_IMAGES.demoCouple);
  const [heroImageTransform, setHeroImageTransform] = useState<CoverImageTransform>(DEFAULT_HERO_TRANSFORM);
  const [customUrlInput, setCustomUrlInput] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  const [welcomeNote, setWelcomeNote] = useState<string>(initialProfile.defaultWelcomeNote);
  const [storyExcerpt, setStoryExcerpt] = useState<string>(initialProfile.defaultStoryExcerpt);
  const [fullStory, setFullStory] = useState<string>(initialProfile.defaultFullStory);
  const [thankYouNote, setThankYouNote] = useState<string>(initialProfile.defaultThankYouNote);

  // Optional Advanced Controls (Collapsed by Default)
  const [showAdvancedStyling, setShowAdvancedStyling] = useState<boolean>(false);
  const [coverLayout, setCoverLayout] = useState<CoverLayoutStyle>(
    (initialThemeSpec.defaultCoverLayout as CoverLayoutStyle) || 'arch-frame'
  );
  const [fontPairing, setFontPairing] = useState<FontPairingStyle>(
    (initialThemeSpec.defaultFontPairing as FontPairingStyle) || 'cormorant-jakarta'
  );
  const [animationsEnabled, setAnimationsEnabled] = useState<boolean>(true);
  const [animationId, setAnimationId] = useState<WebsiteAnimationId>(
    initialThemeSpec.defaultAnimationId || 'liquid-silk'
  );
  const [visibility, setVisibility] = useState<WebsiteVisibilityType>('public');
  const [hideVenue, setHideVenue] = useState<boolean>(false);
  const [hideTargetAmounts, setHideTargetAmounts] = useState<boolean>(false);
  const [hideContributionProgress, setHideContributionProgress] = useState<boolean>(false);
  const [hideContributorNamesPublicly, setHideContributorNamesPublicly] = useState<boolean>(false);
  const [disableGuestbook, setDisableGuestbook] = useState<boolean>(false);
  const [guestbookModerationEnabled, setGuestbookModerationEnabled] = useState<boolean>(false);

  // Step 4: Itinerary & Venue
  const [venue, setVenue] = useState<string>('Umaid Bhawan Gardens, Jodhpur');
  const [venueDirectionsNote, setVenueDirectionsNote] = useState<string>(
    'Valet parking available at Gate 2. Please arrive 20 minutes prior to ceremony commencement.'
  );
  const [venueMapQuery, setVenueMapQuery] = useState<string>('Umaid Bhawan Palace, Jodhpur, Rajasthan');
  const [events, setEvents] = useState<WeddingEventItem[]>(() =>
    buildEventsFromProfile(initialCatSlug, '18 December 2027', 'Umaid Bhawan Gardens, Jodhpur')
  );
  const [newEvtTitle, setNewEvtTitle] = useState<string>('');
  const [newEvtDate, setNewEvtDate] = useState<string>('18 December 2027');
  const [newEvtTime, setNewEvtTime] = useState<string>('7:00 PM Onwards');
  const [newEvtVenue, setNewEvtVenue] = useState<string>('');
  const [newEvtDressCode, setNewEvtDressCode] = useState<string>('Festive Indian Elegance');
  const [newEvtDescription, setNewEvtDescription] = useState<string>('');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  // Step 5: Gift Wishlist
  const [wishlistGoals, setWishlistGoals] = useState<WishlistGoal[]>(() =>
    buildStarterWishlistFromProfile(initialProfile, 1)
  );
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<string>(WISHLIST_CATEGORIES[0]);
  const [newGoalTarget, setNewGoalTarget] = useState<number>(75000);
  const [newGoalDescription, setNewGoalDescription] = useState('');
  const [newGoalExternalUrl, setNewGoalExternalUrl] = useState('');

  // Step 6: Live Preview Viewport & Feedback
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [publishedTenant, setPublishedTenant] = useState<DemoWeddingData | null>(null);

  const activeProfile = getCelebrationProfile(celebrationCategory);
  const urlPrefix = activeProfile.slug === 'wedding' ? 'w' : 'c';

  const applyThemeSelection = (theme: WebsiteThemeExtendedSpec) => {
    setSelectedThemeId(theme.id);
    setPrimaryColor(theme.primaryColor);
    setAccentColor(theme.accentColor);
    setCanvasBg(theme.canvasBg);
    setCoverLayout((theme.defaultCoverLayout as CoverLayoutStyle) || 'arch-frame');
    setFontPairing((theme.defaultFontPairing as FontPairingStyle) || 'cormorant-jakarta');
    setAnimationId(theme.defaultAnimationId || 'liquid-silk');
  };

  const handleResetToThemeDefaults = () => {
    const theme = ALL_WEBSITE_THEMES.find((t) => t.id === selectedThemeId) || ALL_WEBSITE_THEMES[0];
    applyThemeSelection(theme);
    setWebsiteLayout('premium-tab-grid');
    setHeroImageTransform(DEFAULT_HERO_TRANSFORM);
    setAnimationsEnabled(true);
    setDraftNotice(`Restored "${theme.name}" native palette, typography, cover style, and layout defaults.`);
    setTimeout(() => setDraftNotice(null), 4000);
  };

  const applyCategoryDefaults = (catSlug: CelebrationCategorySlug) => {
    const profile = getCelebrationProfile(catSlug);
    setCelebrationCategory(catSlug);
    const recTheme =
      ALL_WEBSITE_THEMES.find((t) => t.id === profile.recommendedThemeId) || ALL_WEBSITE_THEMES[0];
    applyThemeSelection(recTheme);
    setStoryExcerpt(profile.defaultStoryExcerpt);
    setFullStory(profile.defaultFullStory);
    setWelcomeNote(profile.defaultWelcomeNote);
    setThankYouNote(profile.defaultThankYouNote);
    setWishlistGoals(buildStarterWishlistFromProfile(profile));
    setEvents(buildEventsFromProfile(catSlug, weddingDate, venue));

    if (!profile.requireSecondHonoree && partnerTwo === 'Meera Rathore') {
      setPartnerTwo('');
    }
    if (profile.requireSecondHonoree && !partnerTwo.trim()) {
      setPartnerTwo(profile.honoreeTwoPlaceholder.replace(/^e\.g\.\s*/i, ''));
    }
    if (partnerOne === 'Kabir Oberoi' && profile.slug !== 'wedding') {
      setPartnerOne(profile.honoreeOnePlaceholder.replace(/^e\.g\.\s*/i, ''));
    }
  };

  useEffect(() => {
    if (initialCategory) {
      applyCategoryDefaults(initialCategory);
      setCurrentStep(1);
      setPublishedTenant(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCategory]);

  const WIZARD_STEPS = [
    { step: 1, title: 'Celebration Details', short: 'Details' },
    { step: 2, title: 'Choose Your Theme', short: 'Theme' },
    { step: 3, title: 'Personalise Website', short: 'Personalise' },
    { step: 4, title: 'Itinerary & Venue', short: 'Itinerary' },
    { step: 5, title: 'Gift Wishlist', short: 'Wishlist' },
    { step: 6, title: 'Preview & Publish', short: 'Publish' },
  ];

  // Load saved draft cleanly if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem(WIZARD_DRAFT_STORAGE_KEY);
      if (saved) {
        const p = JSON.parse(saved);
        if (p.celebrationCategory) setCelebrationCategory(p.celebrationCategory);
        if (p.email) setEmail(p.email);
        if (p.partnerOne) setPartnerOne(p.partnerOne);
        if (typeof p.partnerTwo === 'string') setPartnerTwo(p.partnerTwo);
        if (p.weddingDate) setWeddingDate(p.weddingDate);
        if (p.weddingDateIso) setWeddingDateIso(p.weddingDateIso);
        if (p.city) setCity(p.city);
        if (p.venue) setVenue(p.venue);
        if (p.venueDirectionsNote) setVenueDirectionsNote(p.venueDirectionsNote);
        if (p.customSlug) {
          setCustomSlug(p.customSlug);
          setSlugTouchedManually(true);
        }
        if (p.selectedThemeId) setSelectedThemeId(p.selectedThemeId);
        if (p.primaryColor) setPrimaryColor(p.primaryColor);
        if (p.accentColor) setAccentColor(p.accentColor);
        if (p.canvasBg) setCanvasBg(p.canvasBg);
        if (p.websiteLayout) setWebsiteLayout(p.websiteLayout);
        if (p.heroImage) setHeroImage(p.heroImage);
        if (p.coupleImage) setCoupleImage(p.coupleImage);
        if (p.heroImageTransform) setHeroImageTransform(p.heroImageTransform);
        if (p.welcomeNote) setWelcomeNote(p.welcomeNote);
        if (p.storyExcerpt) setStoryExcerpt(p.storyExcerpt);
        if (p.fullStory) setFullStory(p.fullStory);
        if (p.thankYouNote) setThankYouNote(p.thankYouNote);
        if (Array.isArray(p.events) && p.events.length > 0) setEvents(p.events);
        if (Array.isArray(p.wishlistGoals)) setWishlistGoals(p.wishlistGoals);
        if (typeof p.currentStep === 'number' && p.currentStep >= 1 && p.currentStep <= 6) {
          setCurrentStep(p.currentStep);
        }
      }
    } catch {
      // ignore malformed draft
    }
  }, []);

  // Automatically suggest URL slug based on honoree names unless edited manually
  useEffect(() => {
    if (!slugTouchedManually) {
      const autoSlug = generateSlugFromPartnerNames(partnerOne, partnerTwo);
      setCustomSlug(autoSlug);
    }
  }, [partnerOne, partnerTwo, slugTouchedManually]);

  const slugValidation = checkSlugAvailability(
    customSlug,
    undefined,
    partnerOne,
    partnerTwo,
    weddingDate
  );

  const baseThemeSpec = useMemo(() => {
    const ext = ALL_WEBSITE_THEMES.find((t) => t.id === selectedThemeId);
    if (ext) return ext;
    const legacy = resolveWeddingTheme(selectedThemeId);
    return (
      ALL_WEBSITE_THEMES.find((t) => t.id === legacy.id) || ALL_WEBSITE_THEMES[0]
    );
  }, [selectedThemeId]);

  const filteredThemes = useMemo(() => {
    if (themeFilter === 'all') return ALL_WEBSITE_THEMES;
    return ALL_WEBSITE_THEMES.filter((t) => t.tierCategory === themeFilter);
  }, [themeFilter]);

  const handleSaveWizardDraft = (continueLater = false) => {
    try {
      const draftPayload = {
        currentStep,
        celebrationCategory,
        email,
        partnerOne,
        partnerTwo,
        weddingDate,
        weddingDateIso,
        city,
        venue,
        venueDirectionsNote,
        customSlug,
        selectedThemeId,
        primaryColor,
        accentColor,
        canvasBg,
        websiteLayout,
        heroImage,
        coupleImage,
        heroImageTransform,
        welcomeNote,
        storyExcerpt,
        fullStory,
        thankYouNote,
        events,
        wishlistGoals,
        savedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      localStorage.setItem(WIZARD_DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
      setDraftNotice(
        continueLater
          ? `Progress saved locally at Step ${currentStep} of 6. You can safely close and resume anytime.`
          : 'Website draft saved in browser storage.'
      );
      setTimeout(() => setDraftNotice(null), 5000);
    } catch {
      // ignore storage quota errors
    }
  };

  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'hero' | 'couple'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setMediaNotice(null);
    try {
      const res = await uploadStudioImage({
        fileOrUrl: file,
        weddingId: slugValidation.normalizedSlug || 'wizard-draft',
        category: target === 'hero' ? 'hero' : 'portrait',
      });
      if (target === 'hero') {
        setHeroImage(res.url);
      } else {
        setCoupleImage(res.url);
      }
      setMediaNotice(
        res.provider === 'cloudinary-signed'
          ? 'Uploaded securely to ShagunShri Cloudinary media CDN.'
          : res.message || 'Curated ShagunShri CDN asset applied safely (Base64 is never persisted).'
      );
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleApplySafeImageUrl = () => {
    const trimmed = customUrlInput.trim();
    if (!isSafeStudioMediaUrl(trimmed)) {
      setValidationError(
        'Please enter a valid HTTPS image URL (Base64 data URLs and unverified scripts are blocked for security).'
      );
      return;
    }
    setValidationError(null);
    setHeroImage(trimmed);
    setMediaNotice('Custom HTTPS cover photograph applied.');
    setCustomUrlInput('');
  };

  const validateStep = (stepNumber: number): boolean => {
    setValidationError(null);
    if (stepNumber === 1) {
      if (!email.trim() || !email.includes('@')) {
        setValidationError('Please enter a valid account email address to manage your website.');
        return false;
      }
      if (!partnerOne.trim()) {
        setValidationError(`Please enter ${activeProfile.honoreeOneLabel} to continue.`);
        return false;
      }
      if (activeProfile.requireSecondHonoree && !partnerTwo.trim()) {
        setValidationError(`Please enter ${activeProfile.honoreeTwoLabel} to continue.`);
        return false;
      }
      if (!weddingDate.trim()) {
        setValidationError(`Please specify your ${activeProfile.dateLabel.toLowerCase()}.`);
        return false;
      }
      if (!slugValidation.isAvailable) {
        setValidationError(slugValidation.statusMessage);
        return false;
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (!validateStep(currentStep)) return;
    setCurrentStep((prev) => Math.min(6, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevStep = () => {
    setValidationError(null);
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddOrSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvtTitle.trim()) return;
    const item: WeddingEventItem = {
      id: editingEventId || `wiz_evt_${Date.now()}`,
      title: newEvtTitle.trim(),
      date: newEvtDate.trim() || weddingDate,
      time: newEvtTime.trim() || '7:00 PM Onwards',
      venue: newEvtVenue.trim() || venue,
      dressCode: newEvtDressCode.trim() || 'Festive Indian Attire',
      description:
        newEvtDescription.trim() ||
        'Join our family and loved ones for this auspicious celebration gathering.',
    };
    if (editingEventId) {
      setEvents((prev) => prev.map((ev) => (ev.id === editingEventId ? item : ev)));
      setEditingEventId(null);
    } else {
      setEvents((prev) => [...prev, item]);
    }
    setNewEvtTitle('');
    setNewEvtDescription('');
  };

  const handleEditEventClick = (ev: WeddingEventItem) => {
    setEditingEventId(ev.id);
    setNewEvtTitle(ev.title);
    setNewEvtDate(ev.date);
    setNewEvtTime(ev.time);
    setNewEvtVenue(ev.venue);
    setNewEvtDressCode(ev.dressCode);
    setNewEvtDescription(ev.description);
  };

  const handleRemoveEvent = (id: string) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    if (editingEventId === id) {
      setEditingEventId(null);
      setNewEvtTitle('');
    }
  };

  const handleAddGoalInWizard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    const cleanedExternal = newGoalExternalUrl.trim();
    const safeExternal =
      cleanedExternal && cleanedExternal.startsWith('https://') ? cleanedExternal : undefined;

    const goal: WishlistGoal = {
      id: `wiz_goal_${Date.now()}`,
      title: newGoalTitle.trim(),
      category: newGoalCategory,
      description:
        newGoalDescription.trim() ||
        'A meaningful milestone added to our personalised ShagunShri gift wishlist.',
      coupleNote: 'Thank you for blessing this dream with us!',
      targetAmount: Math.max(1000, Number(newGoalTarget) || 50000),
      raisedAmount: 0,
      contributorsCount: 0,
      image:
        newGoalCategory === 'Dream honeymoon' || newGoalCategory === 'International travel'
          ? SHAGUNLY_IMAGES.goalHoneymoon
          : newGoalCategory === 'Home appliances' || newGoalCategory === 'Experiences'
          ? SHAGUNLY_IMAGES.goalCulinary
          : SHAGUNLY_IMAGES.goalHome,
      externalProductUrl: safeExternal,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: wishlistGoals.length,
    };
    setWishlistGoals((prev) => [...prev, goal]);
    setNewGoalTitle('');
    setNewGoalDescription('');
    setNewGoalExternalUrl('');
  };

  const handleRemoveWizardGoal = (id: string) => {
    setWishlistGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const handlePublishNewWedding = (asDraftOnly = false) => {
    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }

    const p1 = partnerOne.trim() || 'Kabir Oberoi';
    const p2 = partnerTwo.trim();
    const coupleNames = formatHonoreeDisplayNames(p1, p2, celebrationCategory);
    const s1 = p1.split(/\s+/)[0] || 'ShagunShri';
    const s2 = p2 ? p2.split(/\s+/)[0] : '';
    const computedHashtag = s2
      ? `#${s1}${activeProfile.defaultHashtagPrefix}${s2}`
      : `#${s1}${activeProfile.defaultHashtagPrefix}`;

    const wantsImmediatePublish = !asDraftOnly;
    const hasCreditAvailable = activeAccountUsageSummary.celebrationsRemaining > 0;
    const shouldSaveDraftFirst = !wantsImmediatePublish || !hasCreditAvailable;

    const created = createOrRegisterCoupleTenant({
      email,
      partnerOne: p1,
      partnerTwo: p2,
      coupleNames,
      honoreeRoleLabel: activeProfile.honoreeHeading,
      hashtag: computedHashtag,
      slug: slugValidation.normalizedSlug,
      weddingDate,
      weddingDateIso,
      city,
      venue,
      heroImage,
      coupleImage,
      storyExcerpt,
      fullStory,
      welcomeNote,
      thankYouNote,
      themeId: baseThemeSpec.id,
      celebrationCategory,
      recipientUpiId: '',
      recipientAccountHolder: '',
      publicationStatus: 'draft',
      onboardingCompleted: !shouldSaveDraftFirst,
      onboardingStep: 6,
      events,
      wishlist: wishlistGoals,
      themeConfig: {
        themeId: baseThemeSpec.id,
        websiteLayout,
        primaryColor,
        accentColor,
        secondaryAccentColor: baseThemeSpec.secondaryAccentColor,
        canvasBg,
        textColor: baseThemeSpec.textColor,
        borderColor: baseThemeSpec.borderColor,
        fontPairing,
        coverLayout,
        animationsEnabled,
        animationId,
        heroImageTransform,
        venueDirectionsNote,
        venueMapQuery,
        sectionVisibility: {
          story: true,
          milestones: true,
          wishlist: true,
          events: true,
          gallery: true,
          guestbook: !disableGuestbook,
          thankYou: true,
          digital_invitation: true,
        },
      },
      privacy: {
        visibility,
        hideVenue,
        hideTargetAmounts,
        hideContributionProgress,
        hideContributorNamesPublicly,
        disableGuestbook,
        guestbookModerationEnabled,
        deletionRequested: false,
      },
    });

    loginDemoCouple(
      created.ownerEmail,
      created.coupleNames,
      created.id,
      created.slug,
      created.weddingDate,
      created.city,
      created.themeId
    );

    localStorage.removeItem(WIZARD_DRAFT_STORAGE_KEY);

    if (wantsImmediatePublish) {
      const pubRes = created.id
        ? publishWeddingChanges(created.id)
        : { success: false, requiresUpgrade: true };
      if (!pubRes.success && pubRes.requiresUpgrade) {
        setUpgradeReason(pubRes.error);
        setUpgradePublishTarget(created);
        return;
      }
      setPublishedTenant(pubRes.wedding || created);
      return;
    }

    setPublishedTenant(created);
  };

  const progressPercent = Math.round((currentStep / WIZARD_STEPS.length) * 100);
  const currentStepMeta = WIZARD_STEPS[currentStep - 1];
  const displayHonorees = formatHonoreeDisplayNames(partnerOne, partnerTwo, celebrationCategory);

  const focalPointObjectPosition =
    heroImageTransform.focalPoint === 'top'
      ? 'center top'
      : heroImageTransform.focalPoint === 'bottom'
      ? 'center bottom'
      : heroImageTransform.focalPoint === 'left'
      ? 'left center'
      : heroImageTransform.focalPoint === 'right'
      ? 'right center'
      : 'center center';

  if (publishedTenant) {
    const pubProfile = getCelebrationProfile(publishedTenant.celebrationCategory);
    const pubPrefix = pubProfile.slug === 'wedding' ? 'w' : 'c';
    const fullUrl =
      pubPrefix === 'c'
        ? getDynamicCelebrationUrl(publishedTenant.slug, 'c')
        : getDynamicWeddingUrl(publishedTenant.slug);
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#782F40] uppercase tracking-wider">
              {publishedTenant.publicationStatus === 'published'
                ? `${pubProfile.title} Website Published · Sandbox Mode`
                : 'Saved as Private Draft · Shubh Free Preview'}
            </div>
            <h1 className="font-serif-luxury text-4xl sm:text-5xl font-bold text-[#262626]">
              Congratulations, {publishedTenant.coupleNames}!
            </h1>
            <p className="text-sm text-[#262626]/75 max-w-xl mx-auto leading-relaxed">
              Your self-service ShagunShri {pubProfile.celebrationNoun} website and gift wishlist are ready. Configure your Direct UPI destination anytime inside <strong>Secure QR Lock</strong> in your Host Dashboard.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] max-w-xl mx-auto space-y-2">
            <div className="text-xs font-semibold text-[#262626]/65">
              Your Personalised Celebration Website URL
            </div>
            <div className="font-mono text-sm sm:text-base font-bold text-[#782F40] break-all">
              {fullUrl}
            </div>
            <div className="text-[11px] text-[#262626]/60">
              Slug reserved in multi-tenant registry:{' '}
              <strong>
                /{pubPrefix}/{publishedTenant.slug}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onViewLiveDemo(publishedTenant.slug)}
              className="px-6 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <span>
                Visit /{pubPrefix}/{publishedTenant.slug}
              </span>
              <ExternalLink className="w-4 h-4 text-[#E4D5C3]" />
            </button>

            {onOpenDashboard && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-6 py-3.5 rounded-lg bg-[#262626] hover:bg-black text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4 text-[#B89A5E]" />
                <span>Open Host Dashboard</span>
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header & Draft Action Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-7">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#782F40]">
            <Sparkles className="w-4 h-4 text-[#B89A5E]" />
            <span>
              Step {currentStep} of 6 · {activeProfile.title} Self-Service Website Builder
            </span>
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626]">
            Design Your Celebration Website
          </h1>
          <p className="text-sm text-[#262626]/75 leading-relaxed">
            Free to design with ready-made templates and live previews across 13 Indian celebrations (<em className="font-serif-luxury font-semibold text-[15px] text-[#9C6A2C]">Shagun se sapno tak...</em>). Pay only when you publish, with 0% gift commission.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSaveWizardDraft(false)}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#E4D5C3]/30 text-[#262626] border border-[#E4D5C3] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5 text-[#782F40]" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            onClick={() => handleSaveWizardDraft(true)}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#E4D5C3]/30 text-[#262626] border border-[#E4D5C3] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-[#B89A5E]" />
            <span>Continue Later</span>
          </button>
          {onOpenDashboard && (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-3.5 py-2 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span>Host Dashboard</span>
            </button>
          )}
        </div>
      </div>

      {/* 6-Step Progress Bar & Interactive Step Selector */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-4 sm:p-5 mb-7 space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#782F40]">
            Step {currentStep} of 6: {currentStepMeta.title}
          </span>
          <span className="font-semibold text-[#262626]/70 tabular-nums">
            {progressPercent}% Complete
          </span>
        </div>
        <div className="w-full h-2 bg-[#FAF7F2] border border-[#E4D5C3] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#782F40] transition-all duration-300 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {WIZARD_STEPS.map((s) => {
            const isActive = s.step === currentStep;
            const isCompleted = s.step < currentStep;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  if (s.step > currentStep && !validateStep(currentStep)) return;
                  setValidationError(null);
                  setCurrentStep(s.step);
                }}
                className={`px-3 py-2.5 rounded-xl text-left text-xs font-medium border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#782F40] text-white border-[#782F40] font-semibold shadow-sm'
                    : isCompleted
                    ? 'bg-emerald-50/80 text-emerald-900 border-emerald-200'
                    : 'bg-[#FAF7F2] text-[#262626]/75 border-[#E4D5C3] hover:border-[#B89A5E]'
                }`}
              >
                <div className="text-[10px] tabular-nums opacity-75">Step 0{s.step}</div>
                <div className="truncate font-semibold">{s.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {draftNotice && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2.5 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{draftNotice}</span>
        </div>
      )}

      {validationError && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-center gap-2.5 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Main Step Card */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 sm:p-8 lg:p-10">
        {/* ================================================================ */}
        {/* STEP 1: CELEBRATION DETAILS                                      */}
        {/* ================================================================ */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4D5C3] pb-5">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Step 1 of 6 · Celebration Details
                </span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                  Set Up Your Celebration &amp; Custom URL
                </h2>
                <p className="text-sm text-[#262626]/75 mt-1">
                  Pick from all 13 occasions—starter themes, stories, ceremonies, and wishlist goals auto-fill immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWorkspaceSwitcher((prev) => !prev)}
                className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold text-[#262626] hover:border-[#782F40] transition-colors cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Users className="w-3.5 h-3.5 text-[#782F40]" />
                <span>
                  {showWorkspaceSwitcher
                    ? 'Hide Existing Demo Tenants'
                    : `Switch Existing Tenant (${weddings.length})`}
                </span>
              </button>
            </div>

            {showWorkspaceSwitcher && (
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                <div className="text-xs font-semibold text-[#782F40]">
                  Jump Directly Into an Existing Multi-Tenant Celebration Workspace:
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {weddings.map((w) => {
                    const p = getCelebrationProfile(w.celebrationCategory);
                    const pref = p.slug === 'wedding' ? 'w' : 'c';
                    return (
                      <div
                        key={w.id}
                        className="p-3.5 rounded-xl bg-white border border-[#E4D5C3] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-serif-luxury text-lg font-bold text-[#262626] truncate">
                            {w.coupleNames}
                          </div>
                          <div className="text-[11px] text-[#262626]/70 truncate">
                            /{pref}/{w.slug} · {w.city}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (w.id) setActiveWeddingById(w.id);
                              loginDemoCouple(
                                w.ownerEmail,
                                w.coupleNames,
                                w.id,
                                w.slug,
                                w.weddingDate,
                                w.city,
                                w.themeId
                              );
                              if (onOpenDashboard) onOpenDashboard();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold hover:bg-[#5E2331] cursor-pointer"
                          >
                            Dashboard
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewLiveDemo(w.slug)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] font-semibold text-[#262626] cursor-pointer"
                          >
                            Visit
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 13 Celebration Categories */}
            <div>
              <label className="block text-xs font-semibold text-[#262626] mb-2">
                Celebration Category (13 Supported Indian Occasions) *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {CELEBRATION_CATEGORIES.map((cat) => {
                  const selected = celebrationCategory === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => applyCategoryDefaults(cat.slug)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#782F40] text-white border-[#782F40] shadow-xs'
                          : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                      }`}
                    >
                      <div className="text-xs font-bold leading-snug">{cat.title}</div>
                      <div
                        className={`text-[10px] mt-0.5 truncate ${
                          selected ? 'text-white/80' : 'text-[#262626]/65'
                        }`}
                      >
                        {cat.hindiSubtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  {activeProfile.honoreeOneLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={partnerOne}
                  onChange={(e) => setPartnerOne(e.target.value)}
                  placeholder={activeProfile.honoreeOnePlaceholder}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  {activeProfile.honoreeTwoLabel}{' '}
                  {activeProfile.requireSecondHonoree ? '*' : '(Optional)'}
                </label>
                <input
                  type="text"
                  required={activeProfile.requireSecondHonoree}
                  value={partnerTwo}
                  onChange={(e) => setPartnerTwo(e.target.value)}
                  placeholder={activeProfile.honoreeTwoPlaceholder}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Calendar Date Picker
                </label>
                <input
                  type="date"
                  value={weddingDateIso}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWeddingDateIso(val);
                    if (val) {
                      const d = new Date(val + 'T00:00:00');
                      if (!isNaN(d.getTime())) {
                        const formatted = d.toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        });
                        setWeddingDate(formatted);
                        setNewEvtDate(formatted);
                      }
                    }
                  }}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Formatted Display Date *
                </label>
                <input
                  type="text"
                  required
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                  placeholder="e.g. 18 December 2027"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Celebration City *
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Jodhpur, Rajasthan"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-1">
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Host Account Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. kabir.meera@demo.shagunly.in"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                />
                {user && (
                  <p className="text-[11px] text-[#262626]/65 mt-1.5">
                    Signed in as <strong>{user.coupleNames}</strong>. Completing this wizard creates an independent celebration tenant.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Personalised Website URL Slug *
                </label>
                <div className="flex items-center rounded-lg border border-[#E4D5C3] bg-[#FAF7F2] overflow-hidden">
                  <span className="px-3 py-2.5 bg-[#E4D5C3]/40 text-xs font-mono text-[#262626]/75 border-r border-[#E4D5C3] select-none">
                    /{urlPrefix}/
                  </span>
                  <input
                    type="text"
                    value={customSlug}
                    onChange={(e) => {
                      setSlugTouchedManually(true);
                      setCustomSlug(normalizeCoupleSlug(e.target.value));
                    }}
                    placeholder="kabir-meera"
                    className="flex-1 px-3 py-2.5 bg-transparent text-sm font-mono font-semibold text-[#782F40] focus:outline-none"
                  />
                </div>
                <div
                  className={`mt-2 px-3 py-2 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    slugValidation.isAvailable
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <span className="font-semibold">{slugValidation.statusMessage}</span>
                  {slugValidation.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {slugValidation.suggestions.slice(0, 3).map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => {
                            setSlugTouchedManually(true);
                            setCustomSlug(sug);
                          }}
                          className="px-2 py-0.5 rounded bg-white border border-amber-300 font-mono text-[11px] text-[#782F40] hover:border-[#782F40] cursor-pointer"
                        >
                          /{urlPrefix}/{sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 2: CHOOSE YOUR THEME                                        */}
        {/* ================================================================ */}
        {currentStep === 2 && (
          <div className="space-y-7">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Step 2 of 6 · 23 Curated Indian &amp; Contemporary Themes
                </span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                  Choose Your Theme, Colour Palette &amp; Layout
                </h2>
                <p className="text-sm text-[#262626]/75 mt-1">
                  Preview all 23 ready-to-use visual themes free. Switch palettes or reset back to theme defaults in one click.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetToThemeDefaults}
                className="px-4 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer self-start"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Theme Defaults</span>
              </button>
            </div>

            {/* Category filter bar */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all' as const, label: `All ${ALL_WEBSITE_THEMES.length} Themes` },
                { id: 'standard' as const, label: 'Standard' },
                { id: 'premium' as const, label: 'Premium' },
                { id: 'exclusive' as const, label: 'Shahi Exclusive' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setThemeFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    themeFilter === tab.id
                      ? 'bg-[#782F40] text-white border-[#782F40]'
                      : 'bg-[#FAF7F2] text-[#262626]/80 border-[#E4D5C3] hover:border-[#782F40]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Large Visual Theme Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[540px] overflow-y-auto pr-1">
              {filteredThemes.map((theme) => {
                const isSelected = selectedThemeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => applyThemeSelection(theme)}
                    className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-[#782F40]/40 shadow-md scale-[1.01]'
                        : 'hover:shadow-sm'
                    }`}
                    style={{
                      backgroundColor: theme.canvasBg,
                      borderColor: isSelected ? theme.primaryColor : theme.borderColor,
                      color: theme.textColor,
                    }}
                  >
                    <div>
                      <div className="relative h-28 overflow-hidden">
                        <OptimizedPicture
                          src={theme.previewImage}
                          alt={theme.name}
                          className="w-full h-full object-cover"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background: `linear-gradient(to top, ${theme.canvasBg} 4%, transparent 65%)`,
                          }}
                        />
                        <span
                          className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold shadow-xs"
                          style={{
                            backgroundColor: theme.badgeBg,
                            color: theme.primaryColor,
                          }}
                        >
                          {theme.tierCategory === 'exclusive'
                            ? 'Shahi Exclusive'
                            : theme.tierCategory === 'premium'
                            ? 'Premium'
                            : 'Standard'}
                        </span>
                      </div>

                      <div className="p-4 pt-2 space-y-1.5">
                        <div
                          className="text-[11px] font-bold truncate"
                          style={{ color: theme.primaryColor }}
                        >
                          {theme.festiveMoodTag}
                        </div>
                        <h3 className="font-serif-luxury text-xl font-bold leading-snug">
                          {theme.name}
                        </h3>
                        <p className="text-xs opacity-80 line-clamp-2 leading-relaxed">
                          {theme.tagline}
                        </p>
                      </div>
                    </div>

                    <div
                      className="px-4 py-2.5 border-t flex items-center justify-between"
                      style={{
                        borderColor: theme.borderColor,
                        backgroundColor: theme.surfaceBg,
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        {[
                          theme.primaryColor,
                          theme.accentColor,
                          theme.secondaryAccentColor,
                          theme.canvasBg,
                        ].map((hex, i) => (
                          <span
                            key={i}
                            className="w-3.5 h-3.5 rounded-full border border-black/25"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span
                        className="text-xs font-bold"
                        style={{ color: theme.primaryColor }}
                      >
                        {isSelected ? 'Selected ✓' : 'Choose Theme'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Suggested Colour Palettes & Ready-Made Website Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 border-t border-[#E4D5C3]">
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#782F40]">
                  <Palette className="w-4 h-4 text-[#B89A5E]" />
                  <span>Suggested Colour Palettes (One-Click Accent Presets)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SUGGESTED_COLOUR_PALETTES.map((pal) => {
                    const active =
                      primaryColor === pal.primaryColor &&
                      accentColor === pal.accentColor &&
                      canvasBg === pal.canvasBg;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => {
                          setPrimaryColor(pal.primaryColor);
                          setAccentColor(pal.accentColor);
                          setCanvasBg(pal.canvasBg);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                            : 'border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#B89A5E]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span
                            className="w-4 h-4 rounded-full border border-black/20"
                            style={{ backgroundColor: pal.primaryColor }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-black/20"
                            style={{ backgroundColor: pal.accentColor }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-black/20"
                            style={{ backgroundColor: pal.canvasBg }}
                          />
                        </div>
                        <div className="text-[11px] font-semibold text-[#262626] truncate">
                          {pal.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div className="text-xs font-bold text-[#782F40]">
                  Ready-Made Website Layout
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {WEBSITE_LAYOUT_OPTIONS.map((opt) => {
                    const active = websiteLayout === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setWebsiteLayout(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                            : 'border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#B89A5E]'
                        }`}
                      >
                        <div className="text-[10px] font-bold text-[#782F40]">{opt.badge}</div>
                        <div className="text-xs font-bold text-[#262626]">{opt.label}</div>
                        <p className="text-[11px] text-[#262626]/70 leading-snug line-clamp-2">
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 3: PERSONALISE YOUR WEBSITE                                 */}
        {/* ================================================================ */}
        {currentStep === 3 && (
          <div className="space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Step 3 of 6 · Personalise Photos, Copy &amp; Framing
                </span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                  Personalise Photographs &amp; {activeProfile.storyKicker}
                </h2>
                <p className="text-sm text-[#262626]/75 mt-1">
                  Select a curated hero photograph or upload your own, position it effortlessly, and refine your welcome message.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWelcomeNote(activeProfile.defaultWelcomeNote);
                  setStoryExcerpt(activeProfile.defaultStoryExcerpt);
                  setFullStory(activeProfile.defaultFullStory);
                  setThankYouNote(activeProfile.defaultThankYouNote);
                  setDraftNotice(`Reset copy to ${activeProfile.title} occasion defaults.`);
                  setTimeout(() => setDraftNotice(null), 3500);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold text-[#782F40] hover:border-[#782F40] cursor-pointer inline-flex items-center gap-1.5 self-start"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Copy to Occasion Defaults</span>
              </button>
            </div>

            {mediaNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                {mediaNotice}
              </div>
            )}

            {/* Cover Image Picker + Image Positioning Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-bold text-[#262626]">
                  Choose Curated Cover Photograph or Upload Your Own
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CURATED_STUDIO_GALLERY_ASSETS.map((asset) => {
                    const isSelected = heroImage === asset.url;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => {
                          setHeroImage(asset.url);
                          if (asset.category === 'portrait') setCoupleImage(asset.url);
                        }}
                        className={`rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#782F40] ring-2 ring-[#782F40]/30'
                            : 'border-[#E4D5C3] hover:border-[#B89A5E]'
                        }`}
                      >
                        <div className="aspect-4/3 bg-[#FAF7F2]">
                          <OptimizedPicture
                            src={asset.url}
                            alt={asset.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-2 bg-white text-[11px] font-semibold flex items-center justify-between gap-1">
                          <span className="truncate">{asset.label}</span>
                          {isSelected && <span className="text-[#782F40]">✓</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#E4D5C3]" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Cover Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={(e) => handleImageFileUpload(e, 'hero')}
                    />
                  </label>
                  <label className="px-4 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#782F40]" />
                    <span>Upload Honoree Portrait</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={(e) => handleImageFileUpload(e, 'couple')}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="Or paste an HTTPS photograph URL..."
                    className="flex-1 px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                  />
                  <button
                    type="button"
                    onClick={handleApplySafeImageUrl}
                    className="px-4 py-2 rounded-lg bg-[#262626] text-white text-xs font-semibold cursor-pointer"
                  >
                    Apply URL
                  </button>
                </div>
              </div>

              {/* Simple Image Positioning Controls & Live Crop Preview */}
              <div className="lg:col-span-5 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
                <div className="text-xs font-bold text-[#782F40]">
                  Cover Photo Framing &amp; Positioning
                </div>
                <div className="relative h-44 rounded-xl overflow-hidden border border-[#E4D5C3]">
                  <img
                    src={heroImage}
                    alt="Cover framing preview"
                    className="w-full h-full object-cover transition-transform duration-200"
                    style={{
                      objectPosition: focalPointObjectPosition,
                      transform: `scale(${heroImageTransform.zoomPct / 100})`,
                    }}
                  />
                  <div
                    className="absolute inset-0 flex items-end p-4"
                    style={{
                      backgroundColor: `rgba(20, 12, 14, ${heroImageTransform.overlayOpacityPct / 100})`,
                    }}
                  >
                    <div className="text-white">
                      <div className="text-[10px] uppercase tracking-wider opacity-85">
                        {activeProfile.title}
                      </div>
                      <div className="font-serif-luxury text-xl font-bold">{displayHonorees}</div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-[#262626] mb-1.5">Focal Point</div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(['center', 'top', 'bottom', 'left', 'right'] as const).map((fp) => (
                      <button
                        key={fp}
                        type="button"
                        onClick={() =>
                          setHeroImageTransform((prev) => ({ ...prev, focalPoint: fp }))
                        }
                        className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize border cursor-pointer ${
                          heroImageTransform.focalPoint === fp
                            ? 'bg-[#782F40] text-white border-[#782F40]'
                            : 'bg-white text-[#262626] border-[#E4D5C3]'
                        }`}
                      >
                        {fp}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-[#262626] mb-1">
                      <span>Zoom</span>
                      <span className="tabular-nums">{heroImageTransform.zoomPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={100}
                      max={125}
                      value={heroImageTransform.zoomPct}
                      onChange={(e) =>
                        setHeroImageTransform((prev) => ({
                          ...prev,
                          zoomPct: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#782F40]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-[#262626] mb-1">
                      <span>Contrast Tint</span>
                      <span className="tabular-nums">{heroImageTransform.overlayOpacityPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={60}
                      value={heroImageTransform.overlayOpacityPct}
                      onChange={(e) =>
                        setHeroImageTransform((prev) => ({
                          ...prev,
                          overlayOpacityPct: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#782F40]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Celebration Copy Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E4D5C3]">
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Welcome Message for Guests
                </label>
                <textarea
                  rows={3}
                  value={welcomeNote}
                  onChange={(e) => setWelcomeNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Personalised Thank-You Message
                </label>
                <textarea
                  rows={3}
                  value={thankYouNote}
                  onChange={(e) => setThankYouNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Headline Story Quote
                </label>
                <textarea
                  rows={2}
                  value={storyExcerpt}
                  onChange={(e) => setStoryExcerpt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  {activeProfile.storyHeading} (Full Narrative)
                </label>
                <textarea
                  rows={2}
                  value={fullStory}
                  onChange={(e) => setFullStory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                />
              </div>
            </div>

            {/* Optional Advanced Customisation Controls (COLLAPSED BY DEFAULT) */}
            <div className="rounded-2xl border border-[#E4D5C3] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdvancedStyling((prev) => !prev)}
                className="w-full px-5 py-3.5 bg-[#FAF7F2] flex items-center justify-between text-left cursor-pointer hover:bg-[#E4D5C3]/25 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#782F40]" />
                  <div>
                    <div className="text-xs font-bold text-[#262626]">
                      Optional Advanced Customisation Controls
                    </div>
                    <div className="text-[11px] text-[#262626]/65">
                      Predefined font pairings, cover arch styles, liquid entrance motion, and guest privacy settings.
                    </div>
                  </div>
                </div>
                {showAdvancedStyling ? (
                  <ChevronUp className="w-4 h-4 text-[#782F40]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#782F40]" />
                )}
              </button>

              {showAdvancedStyling && (
                <div className="p-5 bg-white border-t border-[#E4D5C3] space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#262626] mb-1">
                        Predefined Font Combination
                      </label>
                      <select
                        value={fontPairing}
                        onChange={(e) => setFontPairing(e.target.value as FontPairingStyle)}
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                      >
                        {WEBSITE_FONT_PAIRINGS.map((fp) => (
                          <option key={fp.id} value={fp.id}>
                            {fp.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#262626] mb-1">
                        Cover Layout Architecture
                      </label>
                      <select
                        value={coverLayout}
                        onChange={(e) => setCoverLayout(e.target.value as CoverLayoutStyle)}
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                      >
                        {WEBSITE_COVER_LAYOUTS.map((cl) => (
                          <option key={cl.id} value={cl.id}>
                            {cl.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#262626] mb-1">
                        Entrance &amp; Liquid Motion Preset
                      </label>
                      <select
                        value={animationsEnabled ? animationId : 'none'}
                        onChange={(e) => {
                          const val = e.target.value as WebsiteAnimationId;
                          if (val === 'none') {
                            setAnimationsEnabled(false);
                            setAnimationId('none');
                          } else {
                            setAnimationsEnabled(true);
                            setAnimationId(val);
                          }
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                      >
                        {WEBSITE_ANIMATIONS.map((an) => (
                          <option key={an.id} value={an.id}>
                            {an.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Privacy & Visibility Controls */}
                  <div className="space-y-3 pt-2 border-t border-[#E4D5C3]">
                    <div className="text-xs font-bold text-[#782F40]">
                      Website Visibility &amp; Guest Privacy
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        {
                          id: 'public' as WebsiteVisibilityType,
                          title: 'Public',
                          desc: 'Visible to anyone opening your website link.',
                          icon: Globe,
                        },
                        {
                          id: 'unlisted' as WebsiteVisibilityType,
                          title: 'Unlisted',
                          desc: 'Accessible via direct link; hidden from search engines.',
                          icon: EyeOff,
                        },
                        {
                          id: 'private' as WebsiteVisibilityType,
                          title: 'Private',
                          desc: 'Restricted to owners and co-owners.',
                          icon: Lock,
                        },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = visibility === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setVisibility(opt.id)}
                            className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                              active
                                ? 'border-[#782F40] bg-[#782F40]/5'
                                : 'border-[#E4D5C3] bg-[#FAF7F2]'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-[#262626]">{opt.title}</span>
                              <Icon className="w-3.5 h-3.5 text-[#782F40]" />
                            </div>
                            <p className="text-[11px] text-[#262626]/70">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        {
                          label: 'Hide ceremony venue publicly',
                          checked: hideVenue,
                          onChange: setHideVenue,
                        },
                        {
                          label: 'Hide wishlist target amounts publicly',
                          checked: hideTargetAmounts,
                          onChange: setHideTargetAmounts,
                        },
                        {
                          label: 'Hide contribution progress bars publicly',
                          checked: hideContributionProgress,
                          onChange: setHideContributionProgress,
                        },
                        {
                          label: 'Hide contributor names publicly',
                          checked: hideContributorNamesPublicly,
                          onChange: setHideContributorNamesPublicly,
                        },
                        {
                          label: 'Require host approval before guestbook wishes appear',
                          checked: guestbookModerationEnabled,
                          onChange: setGuestbookModerationEnabled,
                        },
                        {
                          label: 'Disable public digital guestbook',
                          checked: disableGuestbook,
                          onChange: setDisableGuestbook,
                        },
                      ].map((item) => (
                        <label
                          key={item.label}
                          className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-medium text-[#262626] cursor-pointer"
                        >
                          <span>{item.label}</span>
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={(e) => item.onChange(e.target.checked)}
                            className="rounded border-[#E4D5C3] text-[#782F40]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 4: ITINERARY & VENUE                                        */}
        {/* ================================================================ */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Step 4 of 6 · Itinerary &amp; Venue
              </span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Configure Venue Directions &amp; Celebration Schedule
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                Guests access these ceremonies and directions directly from your interactive Itinerary and Venue tiles.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3]">
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  {activeProfile.venueLabel}
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. Umaid Bhawan Gardens, Jodhpur"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Map Search / Landmark Label
                </label>
                <input
                  type="text"
                  value={venueMapQuery}
                  onChange={(e) => setVenueMapQuery(e.target.value)}
                  placeholder="e.g. Umaid Bhawan Palace, Jodhpur, Rajasthan"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Arrival, Valet &amp; Hospitality Note for Guests
                </label>
                <input
                  type="text"
                  value={venueDirectionsNote}
                  onChange={(e) => setVenueDirectionsNote(e.target.value)}
                  placeholder="Parking instructions, airport transfer contact, or landmark guidance..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Add or Edit Ceremony Form */}
              <form
                onSubmit={handleAddOrSaveEvent}
                className="lg:col-span-5 p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3"
              >
                <div className="text-xs font-bold text-[#782F40]">
                  {editingEventId ? 'Edit Schedule Item' : 'Add Ceremony / Schedule Gathering'}
                </div>

                {/* Quick Occasion Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {activeProfile.eventPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNewEvtTitle(preset === 'Custom event' ? '' : preset)}
                      className="px-2.5 py-1 rounded-md bg-white border border-[#E4D5C3] hover:border-[#782F40] text-[11px] font-semibold text-[#782F40] cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#262626] mb-1">
                    Event / Ceremony Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newEvtTitle}
                    onChange={(e) => setNewEvtTitle(e.target.value)}
                    placeholder="e.g. Sangeet & Family Dinner"
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Date
                    </label>
                    <input
                      type="text"
                      value={newEvtDate}
                      onChange={(e) => setNewEvtDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Time / Muhurat
                    </label>
                    <input
                      type="text"
                      value={newEvtTime}
                      onChange={(e) => setNewEvtTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Event Venue / Hall
                    </label>
                    <input
                      type="text"
                      value={newEvtVenue}
                      onChange={(e) => setNewEvtVenue(e.target.value)}
                      placeholder={venue}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Dress Code
                    </label>
                    <input
                      type="text"
                      value={newEvtDressCode}
                      onChange={(e) => setNewEvtDressCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#262626] mb-1">
                    Short Guest Note
                  </label>
                  <textarea
                    rows={2}
                    value={newEvtDescription}
                    onChange={(e) => setNewEvtDescription(e.target.value)}
                    placeholder="Highlights, attire note, or hospitality details..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#E4D5C3]" />
                    <span>{editingEventId ? 'Save Schedule Changes' : 'Add to Itinerary'}</span>
                  </button>
                  {editingEventId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEventId(null);
                        setNewEvtTitle('');
                        setNewEvtDescription('');
                      }}
                      className="px-3 py-2 rounded-lg border border-[#E4D5C3] bg-white text-xs font-semibold text-[#262626] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {/* Right: Current Itinerary List */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-[#262626]">
                    Celebration Schedule ({events.length}{' '}
                    {events.length === 1 ? 'Event' : 'Events'})
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEvents(buildEventsFromProfile(celebrationCategory, weddingDate, venue))
                    }
                    className="text-[11px] font-semibold text-[#782F40] hover:underline cursor-pointer"
                  >
                    Restore Starter {activeProfile.title} Events
                  </button>
                </div>

                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#782F40]">
                        <span>{ev.date}</span>
                        <span>·</span>
                        <span>{ev.time}</span>
                        {ev.dressCode && (
                          <>
                            <span>·</span>
                            <span className="text-[#9C6A2C]">{ev.dressCode}</span>
                          </>
                        )}
                      </div>
                      <h4 className="font-serif-luxury text-lg font-bold text-[#262626]">
                        {ev.title}
                      </h4>
                      <div className="text-xs text-[#262626]/75">{ev.venue}</div>
                      {ev.description && (
                        <p className="text-xs text-[#262626]/70">{ev.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditEventClick(ev)}
                        className="p-1.5 rounded-lg text-[#262626]/60 hover:text-[#782F40] hover:bg-white cursor-pointer"
                        title="Edit event"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveEvent(ev.id)}
                        className="p-1.5 rounded-lg text-[#262626]/50 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        title="Remove event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 5: GIFT WISHLIST                                            */}
        {/* ================================================================ */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Step 5 of 6 · Dream Gift Wishlist (0% Gift Commission)
                </span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                  Curate Your {activeProfile.title} Gift Wishlist
                </h2>
                <p className="text-sm text-[#262626]/75 mt-1">
                  Your Gift Wishlist stays directly accessible on the main landing page. 100% of guest Shagun transfers go directly to your verified UPI destination.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWishlistGoals(buildStarterWishlistFromProfile(activeProfile, 1))}
                className="text-xs font-semibold text-[#782F40] hover:underline cursor-pointer self-start"
              >
                Reset to {activeProfile.title} Starter Goals
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 space-y-4">
                <form
                  onSubmit={handleAddGoalInWizard}
                  className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3"
                >
                  <div className="text-xs font-bold text-[#782F40]">Add Custom Wishlist Goal</div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Goal Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={newGoalTitle}
                      onChange={(e) => setNewGoalTitle(e.target.value)}
                      placeholder="e.g. Swiss Alps Honeymoon or First Home Interiors"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#262626] mb-1">
                        Category
                      </label>
                      <select
                        value={newGoalCategory}
                        onChange={(e) => setNewGoalCategory(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                      >
                        {WISHLIST_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#262626] mb-1">
                        Target Amount (INR)
                      </label>
                      <input
                        type="number"
                        min={1000}
                        max={10000000}
                        value={newGoalTarget}
                        onChange={(e) => setNewGoalTarget(Number(e.target.value) || 25000)}
                        className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626] tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={newGoalDescription}
                      onChange={(e) => setNewGoalDescription(e.target.value)}
                      placeholder="Tell your guests why this milestone matters..."
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Optional Product Reference URL (HTTPS)
                    </label>
                    <input
                      type="url"
                      value={newGoalExternalUrl}
                      onChange={(e) => setNewGoalExternalUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[#E4D5C3]" />
                    <span>Add Goal to Wishlist</span>
                  </button>
                </form>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                  <div className="font-bold">0% ShagunShri Gift Commission · Direct UPI</div>
                  <p className="opacity-85 leading-relaxed">
                    Recipient UPI IDs and QR images are kept isolated from website design. After creating your website, lock your UPI QR safely inside <strong>Secure QR Lock</strong> in your Host Dashboard.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div className="text-xs font-bold text-[#262626]">
                  Active Wishlist Goals ({wishlistGoals.length})
                </div>
                {wishlistGoals.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/70">
                    No wishlist goals added yet. Guests will still be able to send Direct Shagun once your Secure QR Lock is active.
                  </div>
                ) : (
                  wishlistGoals.map((g) => (
                    <div
                      key={g.id}
                      className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-[#782F40]">
                          {g.category}
                        </span>
                        <h4 className="font-serif-luxury text-lg font-bold text-[#262626]">
                          {g.title}
                        </h4>
                        <p className="text-xs text-[#262626]/70">{g.description}</p>
                        <div className="text-xs font-bold text-[#782F40] tabular-nums">
                          Target: ₹{formatInr(g.targetAmount)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveWizardGoal(g.id)}
                        className="p-1.5 rounded-lg text-[#262626]/50 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        title="Remove goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 6: INTERACTIVE LIVE PREVIEW & PUBLISH                       */}
        {/* ================================================================ */}
        {currentStep === 6 && (
          <div className="space-y-7">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Step 6 of 6 · Live Interactive Preview &amp; Publish ({activeProfile.title})
                </span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                  Preview Your Website &amp; Publish Live
                </h2>
                <p className="text-sm text-[#262626]/75 mt-1">
                  Switch between desktop and mobile viewports to inspect your live celebration design before saving privately or publishing.
                </p>
              </div>

              <div className="inline-flex items-center p-1 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] self-start">
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    previewViewport === 'desktop'
                      ? 'bg-[#782F40] text-white'
                      : 'text-[#262626]/75'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    previewViewport === 'mobile'
                      ? 'bg-[#782F40] text-white'
                      : 'text-[#262626]/75'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Interactive Live Website Preview Container */}
              <div className="lg:col-span-8 flex justify-center bg-[#FAF7F2] rounded-2xl border border-[#E4D5C3] p-4 sm:p-6">
                <div
                  className={`w-full rounded-2xl overflow-hidden border shadow-sm transition-all duration-300 ${
                    previewViewport === 'mobile' ? 'max-w-[380px]' : 'max-w-full'
                  }`}
                  style={{
                    backgroundColor: canvasBg,
                    borderColor: baseThemeSpec.borderColor,
                    color: baseThemeSpec.textColor,
                  }}
                >
                  {/* Simulated Browser URL Bar */}
                  <div
                    className="px-4 py-2 border-b flex items-center justify-between text-[11px]"
                    style={{
                      backgroundColor: baseThemeSpec.surfaceBg,
                      borderColor: baseThemeSpec.borderColor,
                    }}
                  >
                    <span className="font-mono font-semibold truncate" style={{ color: primaryColor }}>
                      shagunshri.in/{urlPrefix}/{slugValidation.normalizedSlug}
                    </span>
                    <span className="opacity-70 shrink-0">{baseThemeSpec.name}</span>
                  </div>

                  {/* Hero Section Preview */}
                  <div className="relative h-52 sm:h-60 overflow-hidden">
                    <img
                      src={heroImage}
                      alt={displayHonorees}
                      className="w-full h-full object-cover"
                      style={{
                        objectPosition: focalPointObjectPosition,
                        transform: `scale(${heroImageTransform.zoomPct / 100})`,
                      }}
                    />
                    <div
                      className="absolute inset-0 flex flex-col justify-end p-5 text-white"
                      style={{
                        background: `linear-gradient(to top, rgba(16,10,12,0.78) 12%, rgba(16,10,12,${heroImageTransform.overlayOpacityPct / 100}) 70%)`,
                      }}
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                        {activeProfile.title} · {weddingDate}
                      </div>
                      <h3 className="font-serif-luxury text-2xl sm:text-3xl font-bold leading-tight mt-0.5">
                        {displayHonorees}
                      </h3>
                      <p className="text-xs text-white/85 mt-1 line-clamp-2">{welcomeNote}</p>
                    </div>
                  </div>

                  {/* Preview Body */}
                  <div className="p-4 sm:p-5 space-y-4">
                    {/* Block A: Itinerary & Venue Tiles */}
                    {websiteLayout !== 'classic-scroll' && (
                      <div
                        className={`grid gap-2.5 ${
                          previewViewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'
                        }`}
                      >
                        <div
                          className="p-3 rounded-xl border flex items-center gap-2.5"
                          style={{
                            backgroundColor: baseThemeSpec.surfaceBg,
                            borderColor: baseThemeSpec.borderColor,
                          }}
                        >
                          <Calendar className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">
                              Itinerary ({events.length})
                            </div>
                            <div className="text-[10px] opacity-70 truncate">
                              {events[0]?.title || 'Ceremony Schedule'}
                            </div>
                          </div>
                        </div>
                        <div
                          className="p-3 rounded-xl border flex items-center gap-2.5"
                          style={{
                            backgroundColor: baseThemeSpec.surfaceBg,
                            borderColor: baseThemeSpec.borderColor,
                          }}
                        >
                          <MapPin className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">Venue &amp; Directions</div>
                            <div className="text-[10px] opacity-70 truncate">
                              {hideVenue ? `${city} (Venue Private)` : `${venue}`}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Block B: Direct Gift Wishlist on Main Landing Page */}
                    <div
                      className="p-3.5 rounded-xl border space-y-2.5"
                      style={{
                        backgroundColor: baseThemeSpec.surfaceBg,
                        borderColor: baseThemeSpec.borderColor,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: primaryColor }}>
                          <Gift className="w-4 h-4" />
                          <span>Gift Wishlist (Always Visible · 0% Commission)</span>
                        </div>
                        <span className="text-[10px] opacity-75">{wishlistGoals.length} Goals</span>
                      </div>
                      <div
                        className={`grid gap-2 ${
                          previewViewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'
                        }`}
                      >
                        {wishlistGoals.slice(0, 2).map((g) => (
                          <div
                            key={g.id}
                            className="p-2.5 rounded-lg border text-xs"
                            style={{ borderColor: baseThemeSpec.borderColor }}
                          >
                            <div className="font-bold truncate">{g.title}</div>
                            {!hideTargetAmounts && (
                              <div className="text-[11px] font-semibold mt-0.5" style={{ color: accentColor }}>
                                Goal: ₹{formatInr(g.targetAmount)}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Block C: Remaining Interactive Section Tiles */}
                    <div
                      className={`grid gap-2 ${
                        previewViewport === 'mobile' ? 'grid-cols-2' : 'grid-cols-4'
                      }`}
                    >
                      {[
                        { label: 'Our Story', icon: BookOpen },
                        { label: 'Photo Gallery', icon: Images },
                        { label: 'RSVP', icon: MailCheck },
                        { label: 'Digital Invite', icon: Sparkles },
                        { label: 'Direct Shagun', icon: QrCode },
                        { label: 'Guestbook', icon: MessageSquareHeart },
                        { label: 'Memories Book', icon: Camera },
                        { label: 'Thank You', icon: HeartHandshake },
                      ].map((tile) => {
                        const Icon = tile.icon;
                        return (
                          <div
                            key={tile.label}
                            className="p-2.5 rounded-xl border flex items-center gap-2"
                            style={{
                              backgroundColor: baseThemeSpec.surfaceBg,
                              borderColor: baseThemeSpec.borderColor,
                            }}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: primaryColor }} />
                            <span className="text-[11px] font-semibold truncate">{tile.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Summary & Publish Card */}
              <div className="lg:col-span-4 space-y-4">
                <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3 text-xs">
                  <div className="font-bold text-[#782F40]">Summary Snapshot</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="text-[#262626]/60">Category:</span>
                      <div className="font-semibold text-[#262626]">{activeProfile.title}</div>
                    </div>
                    <div>
                      <span className="text-[#262626]/60">Theme:</span>
                      <div className="font-semibold text-[#262626]">{baseThemeSpec.name}</div>
                    </div>
                    <div>
                      <span className="text-[#262626]/60">Events:</span>
                      <div className="font-semibold text-[#262626]">{events.length} Gatherings</div>
                    </div>
                    <div>
                      <span className="text-[#262626]/60">Wishlist:</span>
                      <div className="font-semibold text-[#262626]">{wishlistGoals.length} Goals</div>
                    </div>
                  </div>
                </div>

                <div className="p-6 rounded-2xl bg-[#262626] text-[#FAF7F2] space-y-5">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#B89A5E]">
                      Free to Design. Pay to Publish. Celebrate Without Gift Commission.
                    </div>
                    <h4 className="font-serif-luxury text-2xl font-bold text-white">
                      {activeAccountUsageSummary.celebrationsRemaining > 0
                        ? `${activeAccountUsageSummary.celebrationsRemaining} Website Credit Ready`
                        : 'Shubh Free Preview (0 Credits)'}
                    </h4>
                    <p className="text-xs text-[#FAF7F2]/75 leading-relaxed">
                      {activeAccountUsageSummary.celebrationsRemaining > 0
                        ? 'Publishing uses 1 Website Publication Credit. All future edits, theme switches, and updates consume 0 credits.'
                        : 'Save your private preview draft free anytime, or unlock publication from Samriddhi (₹499 one-time) with 0% gift commission.'}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => handlePublishNewWedding(false)}
                      className="w-full py-3.5 px-5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4 text-[#E4D5C3]" />
                      <span>
                        {activeAccountUsageSummary.celebrationsRemaining > 0
                          ? `Publish Website (/${urlPrefix}/${slugValidation.normalizedSlug})`
                          : `Upgrade & Publish (/${urlPrefix}/${slugValidation.normalizedSlug})`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePublishNewWedding(true)}
                      className="w-full py-2.5 px-5 rounded-lg bg-white/10 hover:bg-white/15 text-[#FAF7F2] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Save Private Draft (Free Preview)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Wizard Navigation Footer */}
        <div className="mt-8 pt-6 border-t border-[#E4D5C3] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handlePrevStep}
            disabled={currentStep === 1}
            className={`px-4 py-2.5 rounded-lg border border-[#E4D5C3] text-xs font-semibold inline-flex items-center gap-1.5 ${
              currentStep === 1
                ? 'opacity-40 cursor-not-allowed text-[#262626]/50'
                : 'bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 text-[#262626] cursor-pointer'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous Step</span>
          </button>

          {currentStep < 6 && (
            <button
              type="button"
              onClick={handleNextStep}
              className="px-6 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <span>Next: {WIZARD_STEPS[currentStep]?.title}</span>
              <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
            </button>
          )}
        </div>
      </div>

      {upgradePublishTarget && (
        <UpgradeToPublishModal
          isOpen={true}
          wedding={upgradePublishTarget}
          reasonMessage={upgradeReason}
          onClose={() => {
            setPublishedTenant(upgradePublishTarget);
            setUpgradePublishTarget(null);
          }}
          onPublished={(published) => {
            const target = published || upgradePublishTarget;
            setUpgradePublishTarget(null);
            setPublishedTenant(target);
          }}
        />
      )}
    </section>
  );
};
