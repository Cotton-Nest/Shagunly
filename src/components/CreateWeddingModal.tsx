import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import {
  DemoWeddingData,
  WEDDING_THEMES,
  SHAGUNLY_IMAGES,
  WishlistGoal,
  WISHLIST_CATEGORIES,
  WebsiteVisibilityType,
  CoverLayoutStyle,
  FontPairingStyle,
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

const CURATED_COVER_OPTIONS = [
  { label: 'Royal Mandap & Celebration Arch', url: SHAGUNLY_IMAGES.heroWedding },
  { label: 'Festive Host & Family Portrait', url: SHAGUNLY_IMAGES.demoCouple },
  { label: 'Sandstone Heritage Courtyard', url: SHAGUNLY_IMAGES.themePalace },
  { label: 'Dream Travel & Milestone Sunset', url: SHAGUNLY_IMAGES.goalHoneymoon },
  { label: 'First Home Courtyard', url: SHAGUNLY_IMAGES.goalHome },
  { label: 'Artisanal Dining & Hospitality', url: SHAGUNLY_IMAGES.goalCulinary },
];

const WIZARD_DRAFT_STORAGE_KEY = 'shagunly_onboarding_wizard_draft_v2';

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

  const initialCatSlug = initialCategory || 'wedding';
  const initialProfile = getCelebrationProfile(initialCatSlug);

  const [currentStep, setCurrentStep] = useState<number>(initialCategory ? 2 : 1);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [email, setEmail] = useState<string>('kabir.meera@demo.shagunly.in');
  const [partnerOne, setPartnerOne] = useState<string>(
    initialProfile.slug === 'wedding' ? 'Kabir Oberoi' : initialProfile.honoreeOnePlaceholder.replace(/^e\.g\.\s*/i, '')
  );
  const [partnerTwo, setPartnerTwo] = useState<string>(
    initialProfile.slug === 'wedding'
      ? 'Meera Rathore'
      : initialProfile.requireSecondHonoree
      ? initialProfile.honoreeTwoPlaceholder.replace(/^e\.g\.\s*/i, '')
      : ''
  );
  const [celebrationCategory, setCelebrationCategory] = useState<CelebrationCategorySlug>(initialCatSlug);
  const [weddingDate, setWeddingDate] = useState<string>('18 December 2027');
  const [weddingDateIso, setWeddingDateIso] = useState<string>('2027-12-18');
  const [city, setCity] = useState<string>('Jodhpur, Rajasthan');
  const [venue, setVenue] = useState<string>('Umaid Bhawan Gardens, Jodhpur');
  const [heroImage, setHeroImage] = useState<string>(SHAGUNLY_IMAGES.heroWedding);
  const [coupleImage, setCoupleImage] = useState<string>(SHAGUNLY_IMAGES.demoCouple);
  const [storyExcerpt, setStoryExcerpt] = useState<string>(initialProfile.defaultStoryExcerpt);
  const [fullStory, setFullStory] = useState<string>(initialProfile.defaultFullStory);
  const [welcomeNote, setWelcomeNote] = useState<string>(initialProfile.defaultWelcomeNote);
  const [thankYouNote, setThankYouNote] = useState<string>(initialProfile.defaultThankYouNote);
  const [selectedThemeId, setSelectedThemeId] = useState<string>(initialProfile.recommendedThemeId);
  const [coverLayout, setCoverLayout] = useState<CoverLayoutStyle>('arch-frame');
  const [fontPairing, setFontPairing] = useState<FontPairingStyle>('cormorant-jakarta');
  const [animationsEnabled, setAnimationsEnabled] = useState<boolean>(true);

  const [wishlistGoals, setWishlistGoals] = useState<WishlistGoal[]>(() =>
    buildStarterWishlistFromProfile(initialProfile, 1)
  );

  // New goal form fields inside Step 7
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<string>(WISHLIST_CATEGORIES[0]);
  const [newGoalTarget, setNewGoalTarget] = useState<number>(75000);
  const [newGoalDescription, setNewGoalDescription] = useState('');

  // Step 8: Personalized URL Slug
  const [customSlug, setCustomSlug] = useState<string>(() =>
    generateSlugFromPartnerNames(
      initialProfile.slug === 'wedding' ? 'Kabir Oberoi' : initialProfile.honoreeOnePlaceholder.replace(/^e\.g\.\s*/i, ''),
      initialProfile.slug === 'wedding' ? 'Meera Rathore' : initialProfile.requireSecondHonoree ? initialProfile.honoreeTwoPlaceholder.replace(/^e\.g\.\s*/i, '') : ''
    )
  );
  const [slugTouchedManually, setSlugTouchedManually] = useState<boolean>(false);

  // Step 9: Privacy settings
  const [visibility, setVisibility] = useState<WebsiteVisibilityType>('public');
  const [hideVenue, setHideVenue] = useState<boolean>(false);
  const [hideTargetAmounts, setHideTargetAmounts] = useState<boolean>(false);
  const [hideContributionProgress, setHideContributionProgress] = useState<boolean>(false);
  const [hideContributorNamesPublicly, setHideContributorNamesPublicly] = useState<boolean>(false);
  const [disableGuestbook, setDisableGuestbook] = useState<boolean>(false);
  const [guestbookModerationEnabled, setGuestbookModerationEnabled] = useState<boolean>(false);

  // Feedback banners
  const [validationError, setValidationError] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [publishedTenant, setPublishedTenant] = useState<DemoWeddingData | null>(null);

  const activeProfile = getCelebrationProfile(celebrationCategory);
  const urlPrefix = activeProfile.slug === 'wedding' ? 'w' : 'c';

  const applyCategoryDefaults = (catSlug: CelebrationCategorySlug) => {
    const profile = getCelebrationProfile(catSlug);
    setCelebrationCategory(catSlug);
    setSelectedThemeId(profile.recommendedThemeId);
    setStoryExcerpt(profile.defaultStoryExcerpt);
    setFullStory(profile.defaultFullStory);
    setWelcomeNote(profile.defaultWelcomeNote);
    setThankYouNote(profile.defaultThankYouNote);
    setWishlistGoals(buildStarterWishlistFromProfile(profile));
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
      setCurrentStep(2);
      setPublishedTenant(null);
    }
  }, [initialCategory]);

  const ONBOARDING_STEPS = [
    { step: 1, title: 'Register / Sign In', optional: false },
    { step: 2, title: activeProfile.honoreeHeading, optional: false },
    { step: 3, title: activeProfile.dateLabel, optional: false },
    { step: 4, title: 'Cover Photo', optional: true },
    { step: 5, title: activeProfile.storyKicker, optional: true },
    { step: 6, title: 'Select Theme', optional: false },
    { step: 7, title: 'Gift Wishlist', optional: true },
    { step: 8, title: 'Website URL', optional: false },
    { step: 9, title: 'Privacy Settings', optional: true },
    { step: 10, title: 'Preview & Publish', optional: false },
  ];

  // Load saved onboarding draft on mount if available
  useEffect(() => {
    try {
      const saved = localStorage.getItem(WIZARD_DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.partnerOne) setPartnerOne(parsed.partnerOne);
        if (parsed.partnerTwo) setPartnerTwo(parsed.partnerTwo);
        if (parsed.email) setEmail(parsed.email);
        if (parsed.weddingDate) setWeddingDate(parsed.weddingDate);
        if (parsed.city) setCity(parsed.city);
        if (parsed.venue) setVenue(parsed.venue);
        if (parsed.selectedThemeId) setSelectedThemeId(parsed.selectedThemeId);
        if (parsed.customSlug) setCustomSlug(parsed.customSlug);
        if (parsed.currentStep) setCurrentStep(parsed.currentStep);
      }
    } catch {
      // ignore
    }
  }, []);

  // Automatically suggest URL slug based on couple names unless manually edited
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

  const selectedTheme = resolveWeddingTheme(selectedThemeId);

  const handleSaveWizardDraft = (continueLater = false) => {
    try {
      const draftPayload = {
        currentStep,
        email,
        partnerOne,
        partnerTwo,
        weddingDate,
        city,
        venue,
        selectedThemeId,
        customSlug,
        savedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      localStorage.setItem(WIZARD_DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
      setDraftNotice(
        continueLater
          ? 'Onboarding progress saved locally! You can close or navigate away and resume Step ' +
              currentStep +
              ' anytime.'
          : 'Draft progress saved in browser storage.'
      );
      setTimeout(() => setDraftNotice(null), 5000);
    } catch {
      // ignore
    }
  };

  const validateCurrentStep = (): boolean => {
    setValidationError(null);
    if (currentStep === 1) {
      if (!email.trim() || !email.includes('@')) {
        setValidationError('Please enter a valid demonstration email identifier.');
        return false;
      }
    }
    if (currentStep === 2) {
      if (!partnerOne.trim()) {
        setValidationError(`Please enter ${activeProfile.honoreeOneLabel} to continue.`);
        return false;
      }
      if (activeProfile.requireSecondHonoree && !partnerTwo.trim()) {
        setValidationError(`Please enter ${activeProfile.honoreeTwoLabel} to continue.`);
        return false;
      }
    }
    if (currentStep === 3) {
      if (!weddingDate.trim()) {
        setValidationError(`Please specify your ${activeProfile.dateLabel.toLowerCase()}.`);
        return false;
      }
    }
    if (currentStep === 8) {
      if (!slugValidation.isAvailable) {
        setValidationError(slugValidation.statusMessage);
        return false;
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (!validateCurrentStep()) return;
    setCurrentStep((prev) => Math.min(10, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevStep = () => {
    setValidationError(null);
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSkipOptionalStep = () => {
    setValidationError(null);
    setCurrentStep((prev) => Math.min(10, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddGoalInWizard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    const goal: WishlistGoal = {
      id: `wiz_goal_${Date.now()}`,
      title: newGoalTitle.trim(),
      category: newGoalCategory,
      description:
        newGoalDescription.trim() ||
        'A meaningful milestone added to our personalised ShagunShri wedding wishlist.',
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
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: wishlistGoals.length,
    };
    setWishlistGoals((prev) => [...prev, goal]);
    setNewGoalTitle('');
    setNewGoalDescription('');
  };

  const handleRemoveWizardGoal = (id: string) => {
    setWishlistGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const handlePublishNewWedding = (asDraftOnly = false) => {
    if (!slugValidation.isAvailable) {
      setCurrentStep(8);
      setValidationError(slugValidation.statusMessage);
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
      themeId: selectedTheme.id,
      celebrationCategory,
      recipientUpiId: '',
      recipientAccountHolder: '',
      publicationStatus: 'draft',
      onboardingCompleted: !shouldSaveDraftFirst,
      onboardingStep: 10,
      wishlist: wishlistGoals,
      themeConfig: {
        themeId: selectedTheme.id,
        websiteLayout: 'premium-tab-grid',
        primaryColor: selectedTheme.primaryColor,
        accentColor: selectedTheme.accentColor,
        canvasBg: selectedTheme.canvasBg,
        fontPairing,
        coverLayout,
        animationsEnabled,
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
      const pubRes = created.id ? publishWeddingChanges(created.id) : { success: false, requiresUpgrade: true };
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

  const currentStepMeta = ONBOARDING_STEPS[currentStep - 1];
  const progressPercent = Math.round((currentStep / ONBOARDING_STEPS.length) * 100);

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
                : 'Saved as Private Draft · Sandbox Mode'}
            </div>
            <h1 className="font-serif-luxury text-4xl sm:text-5xl font-bold text-[#262626]">
              Congratulations, {publishedTenant.coupleNames}!
            </h1>
            <p className="text-sm text-[#262626]/75 max-w-xl mx-auto leading-relaxed">
              Your independent multi-tenant ShagunShri {pubProfile.celebrationNoun} website and gift wishlist are ready. Configure your UPI QR destination anytime inside Secure QR Lock in your Host Dashboard.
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
              Slug reserved in multi-tenant registry: <strong>/{pubPrefix}/{publishedTenant.slug}</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onViewLiveDemo(publishedTenant.slug)}
              className="px-6 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <span>Visit /{pubPrefix}/{publishedTenant.slug}</span>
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
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Header & Save Draft Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#782F40]">
            <Sparkles className="w-4 h-4 text-[#B89A5E]" />
            <span>Step {currentStep} of 10 · {activeProfile.title} Onboarding Wizard</span>
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626]">
            Create Your Personalised Celebration Website
          </h1>
          <p className="text-sm text-[#262626]/75 leading-relaxed">
            Set up your independent ShagunShri celebration page (<em className="font-serif-luxury font-semibold text-[15px] text-[#9C6A2C]">Shagun se sapno tak...</em>), claim your unique <strong>/{urlPrefix}/slug</strong> URL, and curate your gift wishlist across 13 occasions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSaveWizardDraft(false)}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#E4D5C3]/30 text-[#262626] border border-[#E4D5C3] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5 text-[#782F40]" />
            <span>Save as Draft</span>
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
              <span>Couple Dashboard</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar & Step Selector Strip */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-4 sm:p-5 mb-8 space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#782F40]">
            Step {currentStep}: {currentStepMeta.title}
            {currentStepMeta.optional ? ' (Optional)' : ' (Required)'}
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
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5">
          {ONBOARDING_STEPS.map((s) => {
            const isActive = s.step === currentStep;
            const isCompleted = s.step < currentStep;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  setValidationError(null);
                  setCurrentStep(s.step);
                }}
                className={`px-2.5 py-2 rounded-lg text-left text-[11px] font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#782F40] text-white border-[#782F40] font-semibold'
                    : isCompleted
                    ? 'bg-emerald-50/70 text-emerald-900 border-emerald-200'
                    : 'bg-[#FAF7F2] text-[#262626]/70 border-[#E4D5C3] hover:border-[#B89A5E]'
                }`}
              >
                <div className="tabular-nums opacity-75">0{s.step}</div>
                <div className="truncate">{s.title}</div>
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
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 sm:p-10">
        {/* STEP 1: REGISTER OR SIGN IN */}
        {currentStep === 1 && (
          <div className="max-w-2xl space-y-6">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">Step 1 of 10 · Account Setup</span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Register a New Couple Account or Switch Demo Tenant
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                In Step 2 Demonstration Mode, accounts operate in isolated browser storage so you can test multi-tenant data isolation across multiple couples before Firebase Auth is connected in Step 3.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('new')}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                  mode === 'new'
                    ? 'border-[#782F40] bg-[#782F40]/5'
                    : 'border-[#E4D5C3] bg-[#FAF7F2]'
                }`}
              >
                <div className="font-serif-luxury text-xl font-bold text-[#262626]">
                  Create New Couple Account
                </div>
                <p className="text-xs text-[#262626]/70 mt-1">
                  Start fresh with the 10-step onboarding wizard and reserve a new /w/slug URL.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('existing')}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                  mode === 'existing'
                    ? 'border-[#782F40] bg-[#782F40]/5'
                    : 'border-[#E4D5C3] bg-[#FAF7F2]'
                }`}
              >
                <div className="font-serif-luxury text-xl font-bold text-[#262626]">
                  Switch Existing Couple ({weddings.length} Tenants)
                </div>
                <p className="text-xs text-[#262626]/70 mt-1">
                  Jump directly into Aarav &amp; Ananya, Rahul &amp; Priya, or Aman &amp; Riya’s dashboard.
                </p>
              </button>
            </div>

            {mode === 'new' ? (
              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-[#262626] mb-1">
                    Couple Account Email (Demonstration Identifier) *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. kabir.meera@demo.shagunly.in"
                    className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                  />
                </div>
                {user && (
                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/80">
                    Currently signed in as <strong>{user.coupleNames}</strong> (<code>/w/{user.slug}</code>). Completing this wizard will create an additional independent couple tenant.
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                <div className="text-xs font-semibold text-[#262626]">
                  Select an Independent Fictional Couple Tenant:
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {weddings.map((w) => (
                    <div
                      key={w.id}
                      className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-serif-luxury text-xl font-bold text-[#262626]">
                          {w.coupleNames}
                        </div>
                        <div className="text-xs text-[#262626]/70">
                          URL: <strong className="text-[#782F40]">/w/{w.slug}</strong> · {w.city} · Theme:{' '}
                          {resolveWeddingTheme(w.themeId).name}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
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
                          className="px-4 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] cursor-pointer"
                        >
                          Open Dashboard →
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewLiveDemo(w.slug)}
                          className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-[#262626] text-xs font-semibold hover:bg-[#E4D5C3]/30 cursor-pointer"
                        >
                          View /w/{w.slug}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: ENTER CELEBRATION CATEGORY & HONOREE NAMES */}
        {currentStep === 2 && (
          <div className="max-w-2xl space-y-5">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Step 2 of 10 · {activeProfile.title} Details
              </span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Select Celebration Type &amp; Enter {activeProfile.honoreeHeading}
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                Choose from all 13 ShagunShri celebration categories—we tailor starter ceremonies, wishlist milestones, and your URL link automatically.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#262626] mb-1">
                Celebration Category (13 Supported Occasions) *
              </label>
              <select
                value={celebrationCategory}
                onChange={(e) => applyCategoryDefaults(e.target.value as CelebrationCategorySlug)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm font-semibold text-[#782F40]"
              >
                {CELEBRATION_CATEGORIES.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.title} ({cat.hindiSubtitle})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  {activeProfile.honoreeTwoLabel} {activeProfile.requireSecondHonoree ? '*' : ''}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  {activeProfile.venueLabel} (Optional)
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. Umaid Bhawan Gardens"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/80 space-y-1.5">
              <div>
                Auto-suggested Celebration URL: <strong className="text-[#782F40]">/{urlPrefix}/{customSlug}</strong> (Customise in Step 8).
              </div>
              <div className="text-[#262626]/70">
                <strong>Direct UPI Security:</strong> Recipient UPI QR details are kept isolated from website editing and can be configured anytime in your Host Dashboard under <strong>Secure QR Lock</strong>.
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SELECT CELEBRATION DATE */}
        {currentStep === 3 && (
          <div className="max-w-2xl space-y-5">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Step 3 of 10 · {activeProfile.dateLabel}
              </span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                When Is Your {activeProfile.title}?
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                We use this date to display a live celebration countdown on your public website and host dashboard.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        setWeddingDate(
                          d.toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                        );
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
            </div>
          </div>
        )}

        {/* STEP 4: UPLOAD WEDDING COVER PHOTOGRAPH */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Step 4 of 10 · Cover &amp; Portrait Photographs (Optional)
              </span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Choose Your Wedding Cover Photograph
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                Select from our curated editorial photography presets or paste a clean image URL. Base64 images are never stored in Firestore documents; direct Cloudinary media uploads will activate in Step 3.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {CURATED_COVER_OPTIONS.map((opt) => {
                const isSelected = heroImage === opt.url;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setHeroImage(opt.url);
                      setCoupleImage(opt.url);
                    }}
                    className={`rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#782F40] ring-2 ring-[#782F40]/30'
                        : 'border-[#E4D5C3] hover:border-[#B89A5E]'
                    }`}
                  >
                    <div className="aspect-4/3 bg-[#FAF7F2]">
                      <OptimizedPicture
                        src={opt.url}
                        alt={opt.label}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3 bg-white flex items-center justify-between text-xs font-semibold">
                      <span>{opt.label}</span>
                      {isSelected && <span className="text-[#782F40]">Selected ✓</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="max-w-xl">
              <label className="block text-xs font-semibold text-[#262626] mb-1">
                Or Paste a Custom Cover Image URL
              </label>
              <input
                type="text"
                value={heroImage}
                onChange={(e) => setHeroImage(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
              />
            </div>
          </div>
        )}

        {/* STEP 5: WRITE A PERSONAL WEDDING STORY */}
        {currentStep === 5 && (
          <div className="max-w-2xl space-y-5">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Step 5 of 10 · Personal Story &amp; Welcome Message (Optional)
              </span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Share Your Love Story With Wedding Guests
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                Make your wedding page feel personal, warm, and rooted in Indian hospitality.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#262626] mb-1">
                Headline Story Quote
              </label>
              <textarea
                rows={2}
                value={storyExcerpt}
                onChange={(e) => setStoryExcerpt(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#262626] mb-1">
                Full Wedding Story
              </label>
              <textarea
                rows={4}
                value={fullStory}
                onChange={(e) => setFullStory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Welcome Message for Guests
                </label>
                <textarea
                  rows={3}
                  value={welcomeNote}
                  onChange={(e) => setWelcomeNote(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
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
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: SELECT A WEDDING WEBSITE THEME */}
        {currentStep === 6 && (
          <div className="space-y-6">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">Step 6 of 10 · Celebration Theme</span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Select One of Eight Vibrant Indian Celebration Themes
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                Each theme features rich jewel-toned palettes, festive Indian ornamental motifs, typography pairings, and cover architecture.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {WEDDING_THEMES.map((theme) => {
                const isSelected = selectedTheme.id === theme.id;
                return (
                  <div
                    key={theme.id}
                    onClick={() => {
                      setSelectedThemeId(theme.id);
                      setCoverLayout(theme.defaultCoverLayout);
                      setFontPairing(theme.defaultFontPairing);
                    }}
                    className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between cursor-pointer transition-all ${
                      isSelected ? 'ring-2 ring-[#782F40]/30 shadow-sm' : 'hover:shadow-xs'
                    }`}
                    style={{
                      backgroundColor: theme.canvasBg,
                      borderColor: isSelected ? theme.primaryColor : theme.borderColor,
                      color: theme.textColor,
                    }}
                  >
                    <div>
                      <div
                        className="h-2 w-full"
                        style={{
                          background: `linear-gradient(90deg, ${theme.primaryColor} 0%, ${theme.accentColor} 50%, ${theme.secondaryAccentColor || theme.accentColor} 100%)`,
                        }}
                      />
                      <div className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span style={{ color: theme.primaryColor }}>
                            {theme.festiveMoodTag || theme.tier}
                          </span>
                          <span className="opacity-65">{theme.defaultCoverLayout}</span>
                        </div>
                        <h3 className="font-serif-luxury text-2xl font-bold leading-snug">
                          {theme.name}
                        </h3>
                        <p className="text-xs font-semibold opacity-90">{theme.tagline}</p>
                        <p className="text-xs opacity-75 leading-relaxed">{theme.description}</p>
                      </div>
                    </div>

                    <div
                      className="p-4 pt-3 border-t flex items-center justify-between"
                      style={{
                        borderColor: theme.borderColor,
                        background: theme.heroBannerGradient || theme.surfaceBg,
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-4 h-4 rounded-full border border-black/25"
                          style={{ backgroundColor: theme.primaryColor }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/25"
                          style={{ backgroundColor: theme.accentColor }}
                        />
                        {theme.secondaryAccentColor && (
                          <span
                            className="w-4 h-4 rounded-full border border-black/25"
                            style={{ backgroundColor: theme.secondaryAccentColor }}
                          />
                        )}
                        <span
                          className="w-4 h-4 rounded-full border border-black/25"
                          style={{ backgroundColor: theme.canvasBg }}
                        />
                      </div>
                      <span
                        className="text-xs font-bold"
                        style={{ color: theme.primaryColor }}
                      >
                        {isSelected ? 'Selected ✓' : 'Select Theme'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E4D5C3]">
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Cover Layout Architecture
                </label>
                <select
                  value={coverLayout}
                  onChange={(e) => setCoverLayout(e.target.value as CoverLayoutStyle)}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                >
                  <option value="arch-frame">Royal Arch Frame</option>
                  <option value="editorial-split">Modern Editorial Split</option>
                  <option value="cinematic-monogram">Centered Monogram Crest</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#262626] mb-1">
                  Typography Pairing
                </label>
                <select
                  value={fontPairing}
                  onChange={(e) => setFontPairing(e.target.value as FontPairingStyle)}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                >
                  <option value="cormorant-jakarta">Cormorant Garamond + Plus Jakarta Sans</option>
                  <option value="editorial-clean">Editorial High-Contrast Serif</option>
                  <option value="classic-serif">Romantic Italic Serif</option>
                  <option value="botanical-modern">Botanical Modern Display</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#262626] cursor-pointer py-2">
                  <input
                    type="checkbox"
                    checked={animationsEnabled}
                    onChange={(e) => setAnimationsEnabled(e.target.checked)}
                    className="rounded border-[#E4D5C3] text-[#782F40]"
                  />
                  <span>Enable Smooth Entrance Animations</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: CREATE DREAM WISHLIST */}
        {currentStep === 7 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-4">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Step 7 of 10 · Dream Wishlist (Optional)
                </span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                  Curate Your Initial Dream Wishlist Goals
                </h2>
                <p className="text-sm text-[#262626]/75 mt-1">
                  Add meaningful wedding gift milestones across our 8 categories. You can also manage, reorder, and customize goals anytime from your Couple Dashboard.
                </p>
              </div>

              <form onSubmit={handleAddGoalInWizard} className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#262626] mb-1">
                    Goal Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newGoalTitle}
                    onChange={(e) => setNewGoalTitle(e.target.value)}
                    placeholder="e.g. Swiss Alps Glacier Express Honeymoon"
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
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4 text-[#E4D5C3]" />
                  <span>Add Goal to Wishlist</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="text-xs font-semibold text-[#262626]">
                Curated Wishlist Goals ({wishlistGoals.length})
              </div>
              {wishlistGoals.map((g) => (
                <div
                  key={g.id}
                  className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-[#782F40]">{g.category}</span>
                    <h4 className="font-serif-luxury text-lg font-bold text-[#262626]">{g.title}</h4>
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
              ))}
            </div>
          </div>
        )}

        {/* STEP 8: CHOOSE PERSONALISED WEBSITE URL */}
        {currentStep === 8 && (
          <div className="max-w-2xl space-y-6">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Step 8 of 10 · Unique Wedding Website URL
              </span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Claim Your Personalised Wedding Website Link
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                Every ShagunShri couple receives an independent <strong>/w/unique-couple-slug</strong> URL. Try typing <code>aarav-ananya</code> or <code>rahul-priya</code> below to test duplicate URL prevention and automatic alternative suggestions.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#262626] mb-1.5">
                Customise Your Wedding URL Slug *
              </label>
              <div className="flex items-center rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] overflow-hidden">
                <span className="px-3.5 py-3 bg-[#E4D5C3]/40 text-xs font-mono text-[#262626]/75 border-r border-[#E4D5C3] select-none">
                  {typeof window !== 'undefined' ? window.location.origin : ''}/w/
                </span>
                <input
                  type="text"
                  value={customSlug}
                  onChange={(e) => {
                    setSlugTouchedManually(true);
                    setCustomSlug(normalizeCoupleSlug(e.target.value));
                  }}
                  placeholder="kabir-meera"
                  className="flex-1 px-3.5 py-3 bg-transparent text-sm font-mono font-semibold text-[#782F40] focus:outline-none"
                />
              </div>
            </div>

            {/* Live Availability Status Box */}
            <div
              className={`p-4 rounded-xl border text-xs space-y-2 ${
                slugValidation.isAvailable
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {slugValidation.isAvailable ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                )}
                <span>{slugValidation.statusMessage}</span>
              </div>

              {slugValidation.suggestions.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <div className="font-semibold text-[#262626]/80">
                    Click an Available Alternative URL:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {slugValidation.suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => {
                          setSlugTouchedManually(true);
                          setCustomSlug(sug);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] hover:border-[#782F40] text-xs font-mono font-semibold text-[#782F40] cursor-pointer"
                      >
                        /w/{sug}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/70">
              Currently Reserved Tenant URLs in Prototype:{' '}
              {weddings.map((w) => (
                <code
                  key={w.id}
                  onClick={() => {
                    setSlugTouchedManually(true);
                    setCustomSlug(w.slug);
                  }}
                  className="inline-block px-2 py-0.5 mx-1 rounded bg-white border border-[#E4D5C3] text-[#782F40] cursor-pointer"
                  title="Click to test duplicate URL prevention"
                >
                  /w/{w.slug}
                </code>
              ))}
            </div>
          </div>
        )}

        {/* STEP 9: CONFIGURE PRIVACY SETTINGS */}
        {currentStep === 9 && (
          <div className="max-w-2xl space-y-6">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Step 9 of 10 · Privacy &amp; Visibility (Optional)
              </span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Control Your Website Visibility &amp; Guest Privacy
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                Choose who can view your wedding page and which financial or venue details are visible publicly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'public' as WebsiteVisibilityType,
                  title: 'Public',
                  desc: 'Anyone with your /w/slug link can view your published wedding website.',
                  icon: Globe,
                },
                {
                  id: 'unlisted' as WebsiteVisibilityType,
                  title: 'Unlisted',
                  desc: 'Accessible via your link, but excluded from discovery and search engine indexing.',
                  icon: EyeOff,
                },
                {
                  id: 'private' as WebsiteVisibilityType,
                  title: 'Private',
                  desc: 'Restricted to authorised wedding owners and co-owners.',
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
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-colors space-y-1.5 ${
                      active
                        ? 'border-[#782F40] bg-[#782F40]/5'
                        : 'border-[#E4D5C3] bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif-luxury text-xl font-bold text-[#262626]">
                        {opt.title}
                      </span>
                      <Icon className="w-4 h-4 text-[#782F40]" />
                    </div>
                    <p className="text-xs text-[#262626]/70 leading-relaxed">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 pt-2">
              {[
                {
                  label: 'Hide wedding ceremony venue publicly',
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
                  label: 'Hide contributor names publicly on the blessings wall',
                  checked: hideContributorNamesPublicly,
                  onChange: setHideContributorNamesPublicly,
                },
                {
                  label: 'Require couple approval before guestbook wishes appear publicly',
                  checked: guestbookModerationEnabled,
                  onChange: setGuestbookModerationEnabled,
                },
                {
                  label: 'Disable public digital guestbook completely',
                  checked: disableGuestbook,
                  onChange: setDisableGuestbook,
                },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-medium text-[#262626] cursor-pointer"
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
        )}

        {/* STEP 10: PREVIEW AND PUBLISH CELEBRATION WEBSITE */}
        {currentStep === 10 && (
          <div className="space-y-6">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Step 10 of 10 · Review, Preview &amp; Publish ({activeProfile.title})
              </span>
              <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-1">
                Ready to Launch Your ShagunShri Celebration Page
              </h2>
              <p className="text-sm text-[#262626]/75 mt-1">
                Review your personalised {activeProfile.celebrationNoun} configuration below. You can publish immediately or save as an unpublished draft in your Host Dashboard.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 p-6 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
                <div className="flex items-center justify-between border-b border-[#E4D5C3] pb-3">
                  <div>
                    <div className="text-xs font-semibold text-[#782F40]">
                      Personalised URL: /{urlPrefix}/{slugValidation.normalizedSlug} · {activeProfile.shortTag}
                    </div>
                    <h3 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                      {formatHonoreeDisplayNames(partnerOne, partnerTwo, celebrationCategory)}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold text-[#782F40]">
                    {selectedTheme.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#262626]/60">{activeProfile.honoreeHeading}:</span>
                    <div className="font-semibold text-[#262626]">
                      {partnerTwo.trim() ? `${partnerOne} & ${partnerTwo}` : partnerOne}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#262626]/60">{activeProfile.dateLabel}:</span>
                    <div className="font-semibold text-[#262626]">{weddingDate}</div>
                  </div>
                  <div>
                    <span className="text-[#262626]/60">Location:</span>
                    <div className="font-semibold text-[#262626]">
                      {hideVenue ? `${city} (Venue Hidden Publicly)` : `${venue}, ${city}`}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#262626]/60">Visibility &amp; Wishlist:</span>
                    <div className="font-semibold text-[#262626] capitalize">
                      {visibility} · {wishlistGoals.length} Wishlist Goals
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E4D5C3] text-xs text-[#262626]/75 italic">
                  “{welcomeNote}”
                </div>
              </div>

              <div className="lg:col-span-5 p-6 rounded-2xl bg-[#262626] text-[#FAF7F2] flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#B89A5E]">
                    Free to Design. Pay to Publish. Celebrate Without Gift Commission.
                  </div>
                  <h4 className="font-serif-luxury text-2xl font-bold text-white">
                    {activeAccountUsageSummary.celebrationsRemaining > 0
                      ? `${activeAccountUsageSummary.celebrationsRemaining} Website Publication Credit Ready · 0% Commission`
                      : 'Shubh Free Preview (0 Credits) · 0% Gift Commission'}
                  </h4>
                  <p className="text-xs text-[#FAF7F2]/75 leading-relaxed">
                    {activeAccountUsageSummary.celebrationsRemaining > 0
                      ? 'Publishing this celebration consumes 1 Website Publication Credit. Subsequent edits, theme changes, and republishing consume 0 additional credits.'
                      : 'Your account starts on Shubh Free Preview (0 website publication credits, up to 5 synthetic demo guests, 15 days preview). Save your private draft free anytime, or upgrade from Samriddhi (₹499) to publish live.'}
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
                        : `Upgrade & Publish Website (/${urlPrefix}/${slugValidation.normalizedSlug})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePublishNewWedding(true)}
                    className="w-full py-2.5 px-5 rounded-lg bg-white/10 hover:bg-white/15 text-[#FAF7F2] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Save Private Draft &amp; Preview
                  </button>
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

          <div className="flex items-center gap-3">
            {currentStepMeta.optional && currentStep < 10 && (
              <button
                type="button"
                onClick={handleSkipOptionalStep}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold text-[#262626]/70 hover:text-[#262626] cursor-pointer"
              >
                Skip Optional Section →
              </button>
            )}

            {currentStep < 10 && (
              <button
                type="button"
                onClick={handleNextStep}
                className="px-6 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <span>Next: {ONBOARDING_STEPS[currentStep]?.title}</span>
                <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
              </button>
            )}
          </div>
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
