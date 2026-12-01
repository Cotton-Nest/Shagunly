import React, { useState } from 'react';
import {
  Globe,
  Gift,
  Image as ImageIcon,
  IndianRupee,
  MessageSquareHeart,
  Share2,
  ShieldCheck,
  Settings,
  ExternalLink,
  Copy,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Lock,
  Sparkles,
  Download,
  AlertTriangle,
  RefreshCw,
  Crown,
  Users,
  Eye,
  EyeOff,
  Calendar,
  LayoutGrid,
} from 'lucide-react';
import {
  WISHLIST_CATEGORIES,
  SHAGUNLY_IMAGES,
  WishlistGoal,
  WebsiteVisibilityType,
  DemoWeddingData,
  formatInr,
  resolveWeddingTheme,
} from '../data/shagunlyData';
import {
  CELEBRATION_CATEGORIES,
  evaluateMembershipExpiry,
  evaluateWebsiteStudioEntitlements,
} from '../data/membershipArchitecture';
import { HERO_DESIGNS_CATALOG } from '../data/heroDesigns';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { getDynamicWeddingUrl } from '../utils/slugEngine';
import {
  buildQrSvgMarkup,
  downloadSvgFile,
} from '../utils/qrCodeGenerator';
import { OptimizedPicture } from './OptimizedPicture';
import { WeddingCardStudio } from './WeddingCardStudio';
import { SecureQrLockStudio } from './SecureQrLockStudio';
import { GuestEventManagerPanel } from './GuestEventManagerPanel';
import { WebsiteCustomisationStudio } from './WebsiteCustomisationStudio';
import { SmartBahiKhataWorkspace } from './SmartBahiKhataWorkspace';
import { UpgradeToPublishModal } from './UpgradeToPublishModal';
import { FullScreenWebsitePreviewModal } from './studio/FullScreenWebsitePreviewModal';
import { WishlistAppearanceControls } from './studio/WishlistAppearanceControls';

export type DashboardSectionId =
  | 'overview'
  | 'celebrations'
  | 'website'
  | 'card-studio'
  | 'guests'
  | 'wishlist'
  | 'themes'
  | 'gallery'
  | 'contributions'
  | 'guestbook'
  | 'share'
  | 'verification'
  | 'membership'
  | 'settings';

interface CoupleDashboardProps {
  onOpenPublicWeddingPage: (slug: string) => void;
  onStartNewOnboarding: () => void;
  onOpenWebInvitationCard?: (cardSlug: string) => void;
  onNavigatePricing?: () => void;
}

const WORKSPACE_TITLES: Record<DashboardSectionId, string> = {
  overview: 'Celebration Overview',
  celebrations: 'My Celebrations',
  website: 'Website Studio',
  themes: 'Website Studio · Theme & Appearance',
  'card-studio': 'Digital Invitations',
  guests: 'Guests & RSVP',
  wishlist: 'Gift Wishlist',
  contributions: 'Smart Bahi-Khata',
  guestbook: 'Memories & Guestbook',
  verification: 'Secure Gifting',
  membership: 'Membership & Add-ons',
  gallery: 'Photo Gallery',
  share: 'Share & QR Suite',
  settings: 'Privacy & Settings',
};

export const CoupleDashboard: React.FC<CoupleDashboardProps> = ({
  onOpenPublicWeddingPage,
  onStartNewOnboarding,
  onOpenWebInvitationCard,
  onNavigatePricing,
}) => {
  const {
    weddings,
    activeWedding,
    activeDraft,
    activeMembership,
    membershipPlans,
    activeAccountUsageSummary,
    setActiveWeddingById,
    setPublicationStatus,
    saveDraftChanges,
    updatePrivacySettings,
    addWishlistGoal,
    updateWishlistGoal,
    duplicateWishlistGoal,
    deleteWishlistGoal,
    reorderWishlistGoals,
    addGalleryPhoto,
    deleteGalleryPhoto,
    moderateGuestbookEntry,
    deleteGuestbookEntry,
    moderateCelebrationMemory,
    deleteCelebrationMemory,
    resetAllDemoTenants,
    activeSecureQrState,
    triggerEmergencyFreezeGifting,
  } = useTenant();

  const { user, loginDemoCouple } = useAuth();

  const [activeSection, setActiveSection] = useState<DashboardSectionId>('overview');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState<boolean>(false);
  const [upgradeModalReason, setUpgradeModalReason] = useState<string | undefined>(undefined);
  const [dashboardPreviewWedding, setDashboardPreviewWedding] =
    useState<DemoWeddingData | null>(null);

  // Wishlist Manager state
  const [goalFormOpen, setGoalFormOpen] = useState<boolean>(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState<string>(WISHLIST_CATEGORIES[0]);
  const [goalTarget, setGoalTarget] = useState<number>(85000);
  const [goalDescription, setGoalDescription] = useState('');
  const [goalCoupleNote, setGoalCoupleNote] = useState('');
  const [goalImage, setGoalImage] = useState<string>(SHAGUNLY_IMAGES.goalHoneymoon);
  const [goalExternalUrl, setGoalExternalUrl] = useState<string>('');
  const [goalIsFulfilled, setGoalIsFulfilled] = useState<boolean>(false);
  const [confirmDeleteGoalId, setConfirmDeleteGoalId] = useState<string | null>(null);

  // Photo Gallery form state
  const [newPhotoUrl, setNewPhotoUrl] = useState<string>(SHAGUNLY_IMAGES.themePalace);
  const [newPhotoCaption, setNewPhotoCaption] = useState<string>('');
  const [newPhotoTag, setNewPhotoTag] = useState<string>('Wedding Celebration');

  const [guestbookStatusFilter, setGuestbookStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'hidden'
  >('all');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleSwitchTenant = (weddingId: string) => {
    const target = weddings.find((w) => w.id === weddingId);
    if (!target) return;
    setActiveWeddingById(weddingId);
    loginDemoCouple(
      target.ownerEmail,
      target.coupleNames,
      target.id,
      target.slug,
      target.weddingDate,
      target.city,
      target.themeId
    );
    showToast(`Switched active SaaS workspace to ${target.coupleNames} (/w/${target.slug})`);
  };

  const fullWeddingUrl = getDynamicWeddingUrl(activeWedding.slug);
  const activeTheme = resolveWeddingTheme(activeWedding.themeConfig?.themeId || activeWedding.themeId);

  // Strictly real metrics — zero fabricated fallback values
  const managedGuestsList = activeWedding.managedGuests || [];
  const totalManagedGuestsCount = managedGuestsList.length;
  const confirmedRsvpCount = managedGuestsList.filter((g) => g.rsvpStatus === 'attending').length;
  const pendingRsvpCount = managedGuestsList.filter(
    (g) => !g.rsvpStatus || g.rsvpStatus === 'awaiting_response' || g.rsvpStatus === 'maybe'
  ).length;
  const totalGoals = activeWedding.wishlist.length;
  const totalRaisedInr = activeWedding.wishlist.reduce((sum, g) => sum + g.raisedAmount, 0);
  const totalWishes = (activeWedding.guestbook || []).length + activeWedding.recentBlessings.length;
  const totalMemories = (activeWedding.memories || []).length;

  // V2.0 / Phase 3 Shared Host-Level Membership Entitlements & Expiry calculation
  const expiryInfo = evaluateMembershipExpiry(activeMembership);
  const guestsUsedCount = activeAccountUsageSummary.guestsUsed;
  const totalGuestAllowanceCount = activeAccountUsageSummary.totalGuestAllowance;
  const eventsUsedCount = activeAccountUsageSummary.celebrationsUsed;
  const totalCelebrationAllowanceCount = activeAccountUsageSummary.totalCelebrationAllowance;
  const wishlistUsedCount = activeWedding.wishlist.length;
  const remainingCredits = Math.max(0, totalCelebrationAllowanceCount - eventsUsedCount);
  const remainingGuestAllowance = Math.max(0, totalGuestAllowanceCount - guestsUsedCount);
  const activeStudioEntitlements = evaluateWebsiteStudioEntitlements(
    activeMembership,
    membershipPlans,
    activeWedding.id
  );
  const unlockedHeroNames = activeStudioEntitlements.unlockedHeroDesignIds
    .map((id) => HERO_DESIGNS_CATALOG.find((d) => d.id === id)?.name || id)
    .filter(Boolean);

  const activeCategoryMeta =
    CELEBRATION_CATEGORIES.find((c) => c.slug === (activeWedding.celebrationCategory || 'wedding')) ||
    CELEBRATION_CATEGORIES[0];

  // Real celebration countdown
  const parsedDateMs = activeWedding.weddingDateIso
    ? Date.parse(activeWedding.weddingDateIso)
    : activeWedding.weddingDate
    ? Date.parse(activeWedding.weddingDate)
    : NaN;
  const daysRemainingDisplay = Number.isNaN(parsedDateMs)
    ? 'Date TBA'
    : parsedDateMs <= Date.now()
    ? 'Celebration Day'
    : `${Math.max(1, Math.ceil((parsedDateMs - Date.now()) / (1000 * 60 * 60 * 24)))} Days`;

  // Scoped celebrations list for active signed-in host vs demo account
  const ownedCelebrations = user?.email
    ? weddings.filter((w) => w.ownerEmail?.toLowerCase() === user.email.toLowerCase())
    : [];
  const hostCelebrations =
    ownedCelebrations.length > 0 && !user?.isDemoSession ? ownedCelebrations : weddings;

  const isPublishedWebsite = activeWedding.publicationStatus === 'published';
  const websiteStatusLabel = expiryInfo.isReadOnly
    ? 'Expired'
    : isPublishedWebsite
    ? 'Published'
    : 'Draft';

  const handleCopyUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fullWeddingUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  const handleSaveWishlistGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWedding.id || !goalTitle.trim()) return;

    if (expiryInfo.isReadOnly) {
      showToast('Your membership validity has expired. Please renew or extend your membership to add or edit wishlist items.');
      return;
    }

    if (editingGoalId) {
      updateWishlistGoal(activeWedding.id, editingGoalId, {
        title: goalTitle.trim(),
        category: goalCategory,
        targetAmount: Math.max(500, Number(goalTarget) || 25000),
        description: goalDescription.trim(),
        coupleNote: goalCoupleNote.trim(),
        image: goalImage,
        externalProductUrl: goalExternalUrl.trim() || undefined,
        isFulfilled: goalIsFulfilled,
      });
      showToast('Wishlist goal updated.');
    } else {
      if (activeWedding.wishlist.length >= activeMembership.wishlistItemsLimit) {
        showToast(
          `Wishlist item limit reached (${activeMembership.wishlistItemsLimit} items on ${activeMembership.planName}). Upgrade your membership to add more wishlist items.`
        );
        return;
      }
      addWishlistGoal(activeWedding.id, {
        title: goalTitle.trim(),
        category: goalCategory,
        targetAmount: Math.max(500, Number(goalTarget) || 25000),
        description:
          goalDescription.trim() ||
          'A meaningful milestone added to our personalised ShagunShri celebration wishlist.',
        coupleNote: goalCoupleNote.trim() || 'Thank you for blessing this dream with us!',
        image: goalImage,
        suggestedAmounts: [501, 1001, 2101, 5001],
        isActive: true,
        externalProductUrl: goalExternalUrl.trim() || undefined,
        isFulfilled: goalIsFulfilled,
      });
      showToast('New dream wishlist goal added.');
    }

    setGoalTitle('');
    setGoalDescription('');
    setGoalCoupleNote('');
    setGoalExternalUrl('');
    setGoalIsFulfilled(false);
    setEditingGoalId(null);
    setGoalFormOpen(false);
  };

  const startEditingGoal = (g: WishlistGoal) => {
    setEditingGoalId(g.id);
    setGoalTitle(g.title);
    setGoalCategory(g.category);
    setGoalTarget(g.targetAmount);
    setGoalDescription(g.description);
    setGoalCoupleNote(g.coupleNote);
    setGoalImage(g.image);
    setGoalExternalUrl(g.externalProductUrl || '');
    setGoalIsFulfilled(Boolean(g.isFulfilled));
    setGoalFormOpen(true);
  };

  const activeCelebrationProfile = getCelebrationProfile(activeWedding.celebrationCategory);

  const handleDownloadInvitationCard = () => {
    const qrSvg = buildQrSvgMarkup(fullWeddingUrl, activeTheme.primaryColor, '#FFFFFF', activeTheme.accentColor);
    const invitationSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 820" width="600" height="820">
      <rect width="600" height="820" rx="24" fill="${activeTheme.canvasBg}" stroke="${activeTheme.accentColor}" stroke-width="4" />
      <rect x="20" y="20" width="560" height="780" rx="18" fill="none" stroke="${activeTheme.primaryColor}" stroke-width="1.5" />
      <text x="300" y="85" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="14" fill="${activeTheme.primaryColor}" letter-spacing="3">SHAGUNSHRI · ${activeCelebrationProfile.title.toUpperCase()} INVITATION</text>
      <text x="300" y="150" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="42" font-weight="600" fill="#262626">${activeWedding.coupleNames}</text>
      <text x="300" y="190" text-anchor="middle" font-family="sans-serif" font-size="15" fill="${activeTheme.primaryColor}">${activeWedding.weddingDate} · ${activeWedding.city}</text>
      <text x="300" y="220" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#555555">${activeWedding.venue}</text>
      <g transform="translate(180, 260)">
        ${qrSvg}
      </g>
      <text x="300" y="560" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="22" font-weight="500" font-style="italic" fill="${activeTheme.primaryColor}">“Shagun se sapno tak...”</text>
      <text x="300" y="595" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#333333">Scan the QR code or visit our personalised celebration website &amp; gift wishlist:</text>
      <rect x="90" y="618" width="420" height="44" rx="10" fill="#FFFFFF" stroke="${activeTheme.borderColor}" />
      <text x="300" y="645" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="${activeTheme.primaryColor}">${fullWeddingUrl}</text>
      <text x="300" y="740" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="18" font-weight="600" fill="${activeTheme.primaryColor}">ShagunShri · ${activeTheme.name} Theme</text>
      <text x="300" y="764" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="14.5" font-weight="600" font-style="italic" fill="#9C6A2C">Shagun se sapno tak...</text>
    </svg>`;
    downloadSvgFile(invitationSvg, `shagunshri-invitation-${activeWedding.slug}.svg`);
    showToast('Downloaded personalised ShagunShri digital invitation card (.svg)!');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#262626]">
      {/* Calm Maroon / Ivory / Gold Host Top Strip */}
      <header className="bg-white border-b border-[#E4D5C3] px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {activeSection !== 'overview' ? (
              <button
                type="button"
                onClick={() => setActiveSection('overview')}
                className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Dashboard</span>
              </button>
            ) : (
              <span className="font-serif-luxury text-lg font-bold text-[#782F40]">
                Host Dashboard
              </span>
            )}

            <span className="text-[#E4D5C3] hidden sm:inline">|</span>

            <button
              type="button"
              onClick={() => setActiveSection('celebrations')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeSection === 'celebrations'
                  ? 'bg-[#782F40] text-white border-[#782F40]'
                  : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#782F40]/50'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span>My Celebrations ({hostCelebrations.length})</span>
            </button>

            {activeSection !== 'overview' && activeSection !== 'celebrations' && (
              <span className="text-xs font-semibold text-[#262626]/70 hidden md:inline">
                {WORKSPACE_TITLES[activeSection]}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeSecureQrState?.giftingFrozen ? (
              <button
                type="button"
                onClick={() => setActiveSection('verification')}
                className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Gifting Frozen · Review</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const res = await triggerEmergencyFreezeGifting({
                    weddingId: activeWedding.id || 'wedding_aarav_ananya',
                    actorEmail: activeWedding.ownerEmail || 'aarav.ananya@demo.shagunly.in',
                    actorRole: 'wedding_owner',
                    reason:
                      'Immediate Emergency Freeze Gifting triggered by host from dashboard.',
                  });
                  if (res.success) {
                    setActiveSection('verification');
                    showToast(
                      'EMERGENCY FREEZE ACTIVATED: Public UPI QR code hidden and gifting paused immediately.'
                    );
                  } else {
                    showToast(res.error || 'Unable to activate Emergency Freeze.');
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-800 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Emergency Freeze</span>
              </button>
            )}

            <button
              type="button"
              onClick={onStartNewOnboarding}
              className="px-3.5 py-1.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-[#E4D5C3]" />
              <span>Create New Celebration</span>
            </button>
          </div>
        </div>
      </header>

      {toastMessage && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-emerald-800 hover:underline text-[11px] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* 1. CLEAN 4-BLOCK OVERVIEW */}
        {activeSection === 'overview' && (
          <div className="space-y-6">
            {/* BLOCK A — CELEBRATION OVERVIEW */}
            <section
              aria-label="Celebration Overview"
              className="bg-white rounded-2xl border border-[#E4D5C3] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
                <div className="w-full sm:w-44 h-32 rounded-xl overflow-hidden border border-[#E4D5C3] shrink-0 bg-[#FAF7F2]">
                  <OptimizedPicture
                    src={activeWedding.heroImage || SHAGUNLY_IMAGES.heroWedding}
                    alt={activeWedding.coupleNames}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="text-xs font-semibold text-[#782F40] flex flex-wrap items-center gap-2">
                    <span>{activeCategoryMeta.title}</span>
                    <span className="text-[#B89A5E]">·</span>
                    <span className="text-[#262626]/70">{activeWedding.weddingDate || 'Date TBA'}</span>
                    <span className="text-[#B89A5E]">·</span>
                    <span
                      className={
                        websiteStatusLabel === 'Published'
                          ? 'text-emerald-800'
                          : websiteStatusLabel === 'Expired'
                          ? 'text-red-800'
                          : 'text-amber-800'
                      }
                    >
                      {websiteStatusLabel}
                    </span>
                  </div>
                  <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626] truncate">
                    {activeWedding.coupleNames}
                  </h1>
                  <p className="text-xs font-mono text-[#262626]/65 truncate">
                    /{activeCelebrationProfile.slug === 'wedding' ? 'w' : 'c'}/{activeWedding.slug}
                  </p>
                </div>
              </div>

              {/* Primary Actions */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveSection('website')}
                  className="px-4 py-2.5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>
                    {isPublishedWebsite ? 'Edit Website' : 'Continue Designing'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDashboardPreviewWedding(activeDraft || activeWedding)}
                  data-testid="dashboard-preview-website-btn"
                  className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white border border-[#782F40]/35 text-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Website</span>
                </button>

                {isPublishedWebsite && (
                  <button
                    type="button"
                    onClick={() => onOpenPublicWeddingPage(activeWedding.slug)}
                    className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Live URL</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#782F40]" />
                  </button>
                )}

                {expiryInfo.isReadOnly ? (
                  onNavigatePricing && (
                    <button
                      type="button"
                      onClick={onNavigatePricing}
                      className="px-4 py-2.5 rounded-xl bg-[#B89A5E] hover:bg-[#a6894e] text-white text-xs font-semibold cursor-pointer"
                    >
                      Renew Membership
                    </button>
                  )
                ) : isPublishedWebsite ? (
                  <button
                    type="button"
                    onClick={() => setActiveSection('share')}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Website</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeWedding.id) return;
                      const res = setPublicationStatus(activeWedding.id, 'published');
                      if (!res.success && res.requiresUpgrade) {
                        setUpgradeModalReason(res.error);
                        setUpgradeModalOpen(true);
                        return;
                      }
                      showToast(
                        res.success
                          ? 'Celebration website published live.'
                          : res.error || 'Could not publish website.'
                      );
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#B89A5E] hover:bg-[#a6894e] text-white text-xs font-semibold cursor-pointer"
                  >
                    Publish Website
                  </button>
                )}
              </div>
            </section>

            {/* BLOCK B — QUICK STATISTICS (Strictly Computed Real Data) */}
            <section
              aria-label="Quick Statistics"
              className="grid grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                <div className="text-xs text-[#262626]/65">Total Managed Guests</div>
                <div className="font-serif-luxury text-3xl font-bold text-[#262626] tabular-nums">
                  {totalManagedGuestsCount}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                <div className="text-xs text-[#262626]/65">Confirmed RSVPs</div>
                <div className="font-serif-luxury text-3xl font-bold text-emerald-800 tabular-nums">
                  {confirmedRsvpCount}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                <div className="text-xs text-[#262626]/65">Pending RSVPs</div>
                <div className="font-serif-luxury text-3xl font-bold text-[#782F40] tabular-nums">
                  {pendingRsvpCount}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                <div className="text-xs text-[#262626]/65">Days Remaining</div>
                <div className="font-serif-luxury text-3xl font-bold text-[#262626] tabular-nums">
                  {daysRemainingDisplay}
                </div>
              </div>
            </section>

            {/* BLOCK C — MANAGE CELEBRATION (8 LARGE INTERACTIVE TILES) */}
            <section aria-label="Manage Celebration" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-luxury text-xl font-bold text-[#262626]">
                  Manage Celebration
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('settings')}
                  className="text-xs font-semibold text-[#782F40] hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Privacy &amp; Settings</span>
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    id: 'website' as DashboardSectionId,
                    title: 'Website Studio',
                    description: 'Edit themes, itinerary, gallery & tiles',
                    meta: `Theme: ${activeTheme.name}`,
                    icon: Globe,
                  },
                  {
                    id: 'guests' as DashboardSectionId,
                    title: 'Guests & RSVP',
                    description: 'Invite families & track responses',
                    meta: `${totalManagedGuestsCount} / ${totalGuestAllowanceCount} guests`,
                    icon: Users,
                  },
                  {
                    id: 'card-studio' as DashboardSectionId,
                    title: 'Digital Invitations',
                    description: 'Design invitation cards & WhatsApp links',
                    meta: 'E-Invites & QR Sync',
                    icon: Sparkles,
                  },
                  {
                    id: 'wishlist' as DashboardSectionId,
                    title: 'Gift Wishlist',
                    description: 'Curate dream gifts & milestones',
                    meta: `${totalGoals} wishlist goal${totalGoals === 1 ? '' : 's'}`,
                    icon: Gift,
                  },
                  {
                    id: 'contributions' as DashboardSectionId,
                    title: 'Smart Bahi-Khata',
                    description: 'Reconcile UPI shagun & family gifts',
                    meta: `₹${formatInr(totalRaisedInr)} verified · 0% fee`,
                    icon: IndianRupee,
                  },
                  {
                    id: 'guestbook' as DashboardSectionId,
                    title: 'Memories & Guestbook',
                    description: 'Approve family wishes & photo memories',
                    meta: `${totalWishes} wishes · ${totalMemories} memories`,
                    icon: MessageSquareHeart,
                  },
                  {
                    id: 'verification' as DashboardSectionId,
                    title: 'Secure Gifting',
                    description: 'Verify UPI QR Lock & safety freeze',
                    meta: activeSecureQrState?.giftingFrozen
                      ? 'Emergency Frozen'
                      : activeSecureQrState?.activeConfig
                      ? 'UPI Verified & Active'
                      : 'Setup Required',
                    icon: ShieldCheck,
                  },
                  {
                    id: 'membership' as DashboardSectionId,
                    title: 'Membership & Add-ons',
                    description: 'View credits, guest limits & validity',
                    meta: `${activeMembership.planName} Plan`,
                    icon: Crown,
                  },
                ].map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => setActiveSection(tile.id)}
                      className="group bg-white hover:bg-[#FAF7F2] rounded-2xl border border-[#E4D5C3] hover:border-[#782F40] p-5 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
                    >
                      <div className="space-y-2.5">
                        <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-center text-[#782F40] group-hover:bg-[#782F40] group-hover:text-white transition-colors">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-serif-luxury text-lg font-bold text-[#262626] group-hover:text-[#782F40]">
                            {tile.title}
                          </div>
                          <p className="text-xs text-[#262626]/70 mt-0.5 leading-snug">
                            {tile.description}
                          </p>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-[#E4D5C3]/70 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#782F40]">
                        <span className="truncate">{tile.meta}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* BLOCK D — MEMBERSHIP SUMMARY */}
            <section
              aria-label="Membership Summary"
              className="bg-white rounded-2xl border border-[#E4D5C3] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 flex-1 text-xs">
                <div>
                  <div className="text-[#262626]/60">Current Plan</div>
                  <div className="font-bold text-[#782F40] mt-0.5">
                    {activeMembership.planName}
                  </div>
                </div>
                <div>
                  <div className="text-[#262626]/60">Publication Credits Left</div>
                  <div className="font-bold text-[#262626] tabular-nums mt-0.5">
                    {remainingCredits} remaining
                  </div>
                </div>
                <div>
                  <div className="text-[#262626]/60">Guest Allowance Left</div>
                  <div className="font-bold text-[#262626] tabular-nums mt-0.5">
                    {remainingGuestAllowance} remaining
                  </div>
                </div>
                <div>
                  <div className="text-[#262626]/60">Studio Allowances</div>
                  <div className="font-bold text-[#262626] tabular-nums mt-0.5">
                    {activeStudioEntitlements.headerDesignsLimit} Headers ·{' '}
                    {activeStudioEntitlements.photoFramesLimit} Frames ·{' '}
                    {activeStudioEntitlements.dividersLimit} Dividers
                  </div>
                </div>
                <div>
                  <div className="text-[#262626]/60">Membership Expiry</div>
                  <div
                    className={`font-bold tabular-nums mt-0.5 ${
                      expiryInfo.isExpired
                        ? 'text-red-700'
                        : expiryInfo.isWarning
                        ? 'text-amber-800'
                        : 'text-emerald-800'
                    }`}
                  >
                    {expiryInfo.isExpired
                      ? 'Expired (Read-Only)'
                      : `${expiryInfo.daysRemaining} Days Remaining`}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveSection('membership')}
                className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer shrink-0"
              >
                Manage Membership
              </button>
            </section>
          </div>
        )}

        {/* MY CELEBRATIONS VIEW */}
        {activeSection === 'celebrations' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
                  My Celebrations
                </h1>
                <p className="text-xs text-[#262626]/70 mt-0.5">
                  Switch between celebrations or launch a new celebration website.
                </p>
              </div>
              <button
                type="button"
                onClick={onStartNewOnboarding}
                className="px-4 py-2.5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4 text-[#E4D5C3]" />
                <span>Create New Celebration</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {hostCelebrations.map((celeb) => {
                const prof = getCelebrationProfile(celeb.celebrationCategory);
                const prefix = prof.slug === 'wedding' ? 'w' : 'c';
                const isSelected = celeb.id === activeWedding.id;
                const statusLabel = expiryInfo.isReadOnly
                  ? 'Expired'
                  : celeb.publicationStatus === 'published'
                  ? 'Published'
                  : 'Draft';

                return (
                  <div
                    key={celeb.id}
                    className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between ${
                      isSelected ? 'border-[#782F40] ring-1 ring-[#782F40]' : 'border-[#E4D5C3]'
                    }`}
                  >
                    <div>
                      <div className="aspect-16/9 bg-[#FAF7F2] border-b border-[#E4D5C3]">
                        <OptimizedPicture
                          src={celeb.heroImage || SHAGUNLY_IMAGES.heroWedding}
                          alt={celeb.coupleNames}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#782F40]">{prof.title}</span>
                          <span
                            className={`font-semibold ${
                              statusLabel === 'Published'
                                ? 'text-emerald-800'
                                : statusLabel === 'Expired'
                                ? 'text-red-800'
                                : 'text-amber-800'
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </div>
                        <h3 className="font-serif-luxury text-xl font-bold text-[#262626] truncate">
                          {celeb.coupleNames}
                        </h3>
                        <div className="text-xs text-[#262626]/65 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#B89A5E]" />
                          <span>{celeb.weddingDate || 'Date TBA'}</span>
                        </div>
                        <div className="text-[11px] font-mono text-[#262626]/55 truncate">
                          /{prefix}/{celeb.slug}
                        </div>
                      </div>
                    </div>

                    <div className="p-4 pt-0 grid grid-cols-3 gap-2 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          if (celeb.id) {
                            handleSwitchTenant(celeb.id);
                            setActiveSection('overview');
                          }
                        }}
                        className="py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] cursor-pointer"
                      >
                        Manage
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (celeb.id) {
                            handleSwitchTenant(celeb.id);
                            setActiveSection('website');
                          }
                        }}
                        className="py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDashboardPreviewWedding(
                            celeb.id === activeWedding.id ? activeDraft || celeb : celeb
                          )
                        }
                        className="py-2 rounded-lg bg-white hover:bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] cursor-pointer whitespace-nowrap"
                      >
                        Preview Website
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MEMBERSHIP & ADD-ONS WORKSPACE */}
        {activeSection === 'membership' && (
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
                  Membership &amp; Add-Ons
                </h2>
                <p className="text-xs text-[#262626]/70 mt-0.5">
                  Shared host-level allowances across your celebrations — 0% ShagunShri gift commission on every plan.
                </p>
              </div>
              {onNavigatePricing && (
                <button
                  type="button"
                  onClick={onNavigatePricing}
                  className="px-4 py-2.5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4 text-[#B89A5E]" />
                  <span>
                    {activeMembership.planSlug === 'shubh'
                      ? 'Upgrade Membership (From ₹499)'
                      : 'Upgrade Plan or Buy Credits'}
                  </span>
                </button>
              )}
            </div>

            {expiryInfo.isReadOnly && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs">
                <strong>Membership Expired — Read-Only Mode:</strong> Existing website data and Digital Bahi-Khata records remain preserved. Renew validity or upgrade to resume editing and publishing.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#262626]/70 font-medium">Shared Guests Used</span>
                  <span className="font-bold text-[#782F40] tabular-nums">
                    {guestsUsedCount} / {totalGuestAllowanceCount}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#E4D5C3] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#782F40] rounded-full"
                    style={{ width: `${activeAccountUsageSummary.guestUtilizationPct}%` }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#262626]/70 font-medium">Publication Credits Used</span>
                  <span className="font-bold text-[#782F40] tabular-nums">
                    {eventsUsedCount} / {totalCelebrationAllowanceCount}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#E4D5C3] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#782F40] rounded-full"
                    style={{ width: `${activeAccountUsageSummary.celebrationUtilizationPct}%` }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#262626]/70 font-medium">Wishlist Items</span>
                  <span className="font-bold text-[#782F40] tabular-nums">
                    {wishlistUsedCount} / {activeMembership.wishlistItemsLimit}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#E4D5C3] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#782F40] rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (wishlistUsedCount / Math.max(1, activeMembership.wishlistItemsLimit)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
                <div className="text-xs text-[#262626]/70 font-medium">Plan Validity</div>
                <div
                  className={`font-serif-luxury text-2xl font-bold tabular-nums ${
                    expiryInfo.isWarning || expiryInfo.isExpired
                      ? 'text-amber-800'
                      : 'text-emerald-800'
                  }`}
                >
                  {expiryInfo.daysRemaining} Days
                </div>
                <div className="text-[11px] text-[#262626]/65">
                  {activeMembership.planName} · {activeMembership.totalValidityDays}d total
                </div>
              </div>
            </div>

            {/* Header & Hero Collection Allowances */}
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-[#782F40]">
                  Header &amp; Hero Design Collection Entitlements
                </div>
                <div className="text-[#262626]/75 tabular-nums">
                  {activeStudioEntitlements.headerDesignsLimit} of 30 Header Designs ·{' '}
                  {activeStudioEntitlements.photoFramesLimit} of 15 Photograph Frames ·{' '}
                  {activeStudioEntitlements.dividersLimit} of 25 Decorative Dividers ·{' '}
                  {activeStudioEntitlements.unlockedThemesLimit} of 23 Website Themes
                </div>
                {unlockedHeroNames.length > 0 && (
                  <div className="text-[11px] font-semibold text-emerald-800">
                    ₹99 Individual Celebration Unlocks on “{activeWedding.coupleNames}”:{' '}
                    {unlockedHeroNames.join(', ')}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('website')}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] hover:border-[#782F40] text-xs font-semibold text-[#782F40] cursor-pointer shrink-0"
              >
                Open Header Studio
              </button>
            </div>
          </div>
        )}

          {/* 2. PHASE 4 WEBSITE CUSTOMISATION STUDIO */}
          {activeSection === 'website' && (
            <WebsiteCustomisationStudio
              initialTool="general"
              onOpenPublicWeddingPage={onOpenPublicWeddingPage}
              onNavigateDashboardSection={setActiveSection}
              onNavigatePricing={onNavigatePricing}
              onNotify={showToast}
            />
          )}

          {/* 3. DREAM WISHLIST MANAGEMENT */}
          {activeSection === 'wishlist' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-[#782F40]">
                      Dream Wishlist Management · 8 Predefined Categories
                    </span>
                    <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                      Manage {activeWedding.coupleNames}’s Wishlist Goals
                    </h2>
                    <p className="text-xs text-[#262626]/70 mt-0.5">
                      Verified financial totals are updated exclusively through gift transactions and cannot be manually overwritten.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDashboardPreviewWedding(activeDraft || activeWedding)}
                      className="px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white border border-[#782F40]/35 text-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview Website</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGoalId(null);
                        setGoalTitle('');
                        setGoalDescription('');
                        setGoalCoupleNote('');
                        setGoalFormOpen((prev) => !prev);
                      }}
                      className="px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 text-[#E4D5C3]" />
                      <span>{goalFormOpen ? 'Close Goal Form' : 'Add New Wishlist Goal'}</span>
                    </button>
                  </div>
                </div>

                {/* Premium Minimal Wishlist Appearance Controls */}
                <WishlistAppearanceControls
                  value={(activeDraft || activeWedding).themeConfig?.wishlistAppearance}
                  onChange={(nextAppearance) => {
                    if (!activeWedding.id) return;
                    const baseConfig =
                      (activeDraft || activeWedding).themeConfig || activeWedding.themeConfig;
                    if (!baseConfig) return;
                    saveDraftChanges(activeWedding.id, {
                      themeConfig: {
                        ...baseConfig,
                        wishlistAppearance: nextAppearance,
                      },
                    });
                  }}
                  hideTargetAmountsPrivacy={Boolean(activeWedding.privacy?.hideTargetAmounts)}
                  onToggleHideTargetAmountsPrivacy={(hide) => {
                    if (!activeWedding.id) return;
                    updatePrivacySettings(activeWedding.id, { hideTargetAmounts: hide });
                  }}
                />

                {goalFormOpen && (
                  <form
                    onSubmit={handleSaveWishlistGoal}
                    className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4"
                  >
                    <h3 className="font-serif-luxury text-2xl font-bold">
                      {editingGoalId ? 'Edit Wishlist Goal' : 'Create New Dream Wishlist Goal'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">Goal Title *</label>
                        <input
                          type="text"
                          required
                          value={goalTitle}
                          onChange={(e) => setGoalTitle(e.target.value)}
                          placeholder="e.g. Northern Lights Glass Igloo Honeymoon"
                          className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Category *</label>
                        <select
                          value={goalCategory}
                          onChange={(e) => setGoalCategory(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        >
                          {WISHLIST_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1">Target Amount in INR *</label>
                        <input
                          type="number"
                          min={500}
                          max={10000000}
                          required
                          value={goalTarget}
                          onChange={(e) => setGoalTarget(Number(e.target.value) || 25000)}
                          className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Cover Photograph Preset</label>
                        <select
                          value={goalImage}
                          onChange={(e) => setGoalImage(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        >
                          <option value={SHAGUNLY_IMAGES.goalHoneymoon}>Coastal Honeymoon Sunset</option>
                          <option value={SHAGUNLY_IMAGES.goalHome}>First Home Living Sanctuary</option>
                          <option value={SHAGUNLY_IMAGES.goalCulinary}>Espresso &amp; Dining Tableware</option>
                          <option value={SHAGUNLY_IMAGES.themePalace}>Royal Heritage Keepsake</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={goalDescription}
                        onChange={(e) => setGoalDescription(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1">Personal Host Note</label>
                        <input
                          type="text"
                          value={goalCoupleNote}
                          onChange={(e) => setGoalCoupleNote(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          External Product Link (Optional Amazon / Store URL)
                        </label>
                        <input
                          type="url"
                          value={goalExternalUrl}
                          onChange={(e) => setGoalExternalUrl(e.target.value)}
                          placeholder="https://example.com/product"
                          className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#262626] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={goalIsFulfilled}
                          onChange={(e) => setGoalIsFulfilled(e.target.checked)}
                        />
                        <span>Mark this wishlist goal as Fulfilled / Completed</span>
                      </label>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setGoalFormOpen(false)}
                          className="px-4 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                        >
                          {editingGoalId ? 'Save Goal Changes' : 'Add Goal to Wishlist'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Goals List */}
                <div className="space-y-4">
                  {activeWedding.wishlist.map((goal, idx) => {
                    const pct =
                      goal.targetAmount > 0
                        ? Math.min(100, Math.round((goal.raisedAmount / goal.targetAmount) * 100))
                        : 0;
                    const isActive = goal.isActive !== false;

                    return (
                      <div
                        key={goal.id}
                        className={`p-5 rounded-2xl border transition-all space-y-4 ${
                          isActive
                            ? 'bg-[#FAF7F2] border-[#E4D5C3]'
                            : 'bg-gray-50 border-gray-200 opacity-75'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#E4D5C3] shrink-0">
                              <OptimizedPicture
                                src={goal.image}
                                alt={goal.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-semibold text-[#782F40]">
                                  {goal.category}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                    isActive
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-gray-200 text-gray-700'
                                  }`}
                                >
                                  {isActive ? 'Active' : 'Inactive (Hidden)'}
                                </span>
                              </div>
                              <h3 className="font-serif-luxury text-xl font-bold text-[#262626]">
                                {goal.title}
                              </h3>
                              <p className="text-xs text-[#262626]/70">{goal.description}</p>
                            </div>
                          </div>

                          {/* Goal Action Controls */}
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                activeWedding.id && reorderWishlistGoals(activeWedding.id, goal.id, 'up')
                              }
                              className="p-2 rounded-lg bg-white border border-[#E4D5C3] text-xs disabled:opacity-40 cursor-pointer"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeWedding.wishlist.length - 1}
                              onClick={() =>
                                activeWedding.id && reorderWishlistGoals(activeWedding.id, goal.id, 'down')
                              }
                              className="p-2 rounded-lg bg-white border border-[#E4D5C3] text-xs disabled:opacity-40 cursor-pointer"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditingGoal(goal)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (activeWedding.id) {
                                  duplicateWishlistGoal(activeWedding.id, goal.id);
                                  showToast(`Duplicated "${goal.title}"`);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                            >
                              Duplicate
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (activeWedding.id) {
                                  updateWishlistGoal(activeWedding.id, goal.id, {
                                    isActive: !isActive,
                                  });
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                            >
                              {isActive ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteGoalId(goal.id)}
                              className="p-2 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs cursor-pointer"
                              title="Delete Goal"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Animated Progress Bar & Per-Goal Privacy Toggles */}
                        <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="font-bold text-[#782F40]">
                                Confirmed (Bahi-Khata): ₹{formatInr(goal.raisedAmount)}
                              </span>
                              {(goal.pendingReportedAmount || 0) > 0 && (
                                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                                  Pending Verification: ₹{formatInr(goal.pendingReportedAmount || 0)}
                                </span>
                              )}
                              <span className="text-[#262626]/65">
                                of ₹{formatInr(goal.targetAmount)} Target ({pct}%)
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-4">
                              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
                                <input
                                  type="checkbox"
                                  checked={Boolean(goal.hideTargetPublicly)}
                                  onChange={(e) =>
                                    activeWedding.id &&
                                    updateWishlistGoal(activeWedding.id, goal.id, {
                                      hideTargetPublicly: e.target.checked,
                                    })
                                  }
                                />
                                <span>Hide Target Publicly</span>
                              </label>
                              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
                                <input
                                  type="checkbox"
                                  checked={Boolean(goal.hideProgressPublicly)}
                                  onChange={(e) =>
                                    activeWedding.id &&
                                    updateWishlistGoal(activeWedding.id, goal.id, {
                                      hideProgressPublicly: e.target.checked,
                                    })
                                  }
                                />
                                <span>Hide Progress Publicly</span>
                              </label>
                            </div>
                          </div>

                          <div className="w-full h-2.5 bg-[#E4D5C3] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#782F40] rounded-full transition-all duration-700"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {confirmDeleteGoalId === goal.id && (
                          <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between text-xs text-red-900">
                            <span>Are you sure you want to delete “{goal.title}”?</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteGoalId(null)}
                                className="px-3 py-1 rounded bg-white border border-red-200 font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeWedding.id) {
                                    deleteWishlistGoal(activeWedding.id, goal.id);
                                    setConfirmDeleteGoalId(null);
                                    showToast('Wishlist goal deleted.');
                                  }
                                }}
                                className="px-3 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. CELEBRATION THEMES (23 CURATED THEMES STUDIO VIEW) */}
          {activeSection === 'themes' && (
            <WebsiteCustomisationStudio
              initialTool="themes"
              onOpenPublicWeddingPage={onOpenPublicWeddingPage}
              onNavigateDashboardSection={setActiveSection}
              onNavigatePricing={onNavigatePricing}
              onNotify={showToast}
            />
          )}

          {/* 5. PHOTO GALLERY */}
          {activeSection === 'gallery' && (
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">Couple Photo Gallery</span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                  Manage Celebration Photographs
                </h2>
                <p className="text-xs text-[#262626]/70 mt-1">
                  All gallery photographs are lazy-loaded with fullscreen lightbox support on your public wedding page.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!activeWedding.id) return;
                  addGalleryPhoto(activeWedding.id, {
                    url: newPhotoUrl,
                    caption: newPhotoCaption || `${activeWedding.coupleNames} Celebration`,
                    eventTag: newPhotoTag || 'Wedding Portrait',
                  });
                  setNewPhotoCaption('');
                  showToast('Added photograph to wedding gallery.');
                }}
                className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Photograph Preset / URL</label>
                  <select
                    value={newPhotoUrl}
                    onChange={(e) => setNewPhotoUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  >
                    <option value={SHAGUNLY_IMAGES.demoCouple}>Royal Couple Portrait</option>
                    <option value={SHAGUNLY_IMAGES.heroWedding}>Palace Mandap Celebration</option>
                    <option value={SHAGUNLY_IMAGES.themePalace}>Heritage Sandstone Courtyard</option>
                    <option value={SHAGUNLY_IMAGES.goalHoneymoon}>Coastal Sunset</option>
                    <option value={SHAGUNLY_IMAGES.goalHome}>First Home Living Room</option>
                    <option value={SHAGUNLY_IMAGES.goalCulinary}>Celebration Banquet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Event Tag</label>
                  <input
                    type="text"
                    value={newPhotoTag}
                    onChange={(e) => setNewPhotoTag(e.target.value)}
                    placeholder="e.g. Sangeet Night"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Caption</label>
                  <input
                    type="text"
                    value={newPhotoCaption}
                    onChange={(e) => setNewPhotoCaption(e.target.value)}
                    placeholder="Describe this moment..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                >
                  + Add Photo
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(activeWedding.gallery || []).map((photo) => (
                  <div
                    key={photo.id}
                    className="rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] overflow-hidden flex flex-col justify-between"
                  >
                    <div className="aspect-4/3">
                      <OptimizedPicture
                        src={photo.url}
                        alt={photo.caption}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#782F40]">{photo.eventTag}</div>
                        <div className="text-xs font-medium truncate">{photo.caption}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          activeWedding.id && deleteGalleryPhoto(activeWedding.id, photo.id)
                        }
                        className="p-1.5 rounded-lg text-[#262626]/50 hover:text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                        title="Remove Photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5B. GUEST LIST, CELEBRATION SWITCHER & RSVP MANAGEMENT */}
          {activeSection === 'guests' && (
            <GuestEventManagerPanel
              onNotify={showToast}
              onNavigatePricing={onNavigatePricing}
              onOpenPublicCelebration={onOpenPublicWeddingPage}
            />
          )}

          {/* 6. PHASE 7: UNIFIED SMART BAHI-KHATA & INTELLIGENT RECONCILIATION */}
          {activeSection === 'contributions' && (
            <SmartBahiKhataWorkspace
              onNotify={showToast}
              onNavigatePricing={onNavigatePricing}
            />
          )}

          {/* 7. DIGITAL GUESTBOOK & CELEBRATION MEMORIES MODERATION */}
          {activeSection === 'guestbook' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-[#782F40]">
                      Phase 5 · Digital Guestbook Moderation &amp; Anti-Spam Filter
                    </span>
                    <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                      Manage Guest Wishes &amp; Blessings
                    </h2>
                    <p className="text-xs text-[#262626]/70 mt-0.5">
                      Supports all 13 celebration categories. External URLs, script tags, and contact harvesting are blocked automatically.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeWedding.privacy?.guestbookModerationEnabled)}
                        onChange={(e) =>
                          activeWedding.id &&
                          updatePrivacySettings(activeWedding.id, {
                            guestbookModerationEnabled: e.target.checked,
                          })
                        }
                      />
                      <span>Require Host Approval Before Publishing</span>
                    </label>
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer text-red-800">
                      <input
                        type="checkbox"
                        checked={Boolean(activeWedding.privacy?.disableGuestbook)}
                        onChange={(e) =>
                          activeWedding.id &&
                          updatePrivacySettings(activeWedding.id, {
                            disableGuestbook: e.target.checked,
                          })
                        }
                      />
                      <span>Disable Public Guestbook</span>
                    </label>
                  </div>
                </div>

                {/* Status Filter Pills */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: `All (${(activeWedding.guestbook || []).length})` },
                      {
                        id: 'pending',
                        label: `Pending (${
                          (activeWedding.guestbook || []).filter((g) => g.status === 'pending').length
                        })`,
                      },
                      {
                        id: 'approved',
                        label: `Approved (${
                          (activeWedding.guestbook || []).filter((g) => g.status === 'approved').length
                        })`,
                      },
                      {
                        id: 'hidden',
                        label: `Hidden (${
                          (activeWedding.guestbook || []).filter((g) => g.status === 'hidden').length
                        })`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setGuestbookStatusFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        guestbookStatusFilter === f.id
                          ? 'bg-[#782F40] text-white'
                          : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {(activeWedding.guestbook || []).filter((entry) =>
                    guestbookStatusFilter === 'all' ? true : entry.status === guestbookStatusFilter
                  ).length === 0 ? (
                    <div className="p-8 text-center rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/65">
                      No guestbook messages match this filter. Guests can click “Leave a Wish” on your public celebration page.
                    </div>
                  ) : (
                    (activeWedding.guestbook || [])
                      .filter((entry) =>
                        guestbookStatusFilter === 'all' ? true : entry.status === guestbookStatusFilter
                      )
                      .map((entry) => (
                        <div
                          key={entry.id}
                          className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#262626]">{entry.guestName}</span>
                              <span className="text-xs text-[#262626]/60">({entry.relation})</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                  entry.status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : entry.status === 'pending'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-gray-200 text-gray-700'
                                }`}
                              >
                                {entry.status}
                              </span>
                              <span className="text-[11px] text-[#262626]/55">
                                {entry.displayDate || entry.createdAtIso}
                              </span>
                            </div>
                            <p className="text-xs italic text-[#262626]/85">“{entry.message}”</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {entry.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeWedding.id) {
                                    moderateGuestbookEntry(activeWedding.id, entry.id, 'approved');
                                    showToast(`Approved guestbook wish from ${entry.guestName}.`);
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {entry.status !== 'hidden' && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeWedding.id) {
                                    moderateGuestbookEntry(activeWedding.id, entry.id, 'hidden');
                                    showToast(`Hid guestbook wish from ${entry.guestName}.`);
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                              >
                                Hide
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (activeWedding.id) {
                                  deleteGuestbookEntry(activeWedding.id, entry.id);
                                  showToast('Deleted guestbook entry.');
                                }
                              }}
                              className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                              title="Delete Wish"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>

              {/* Phase 5: Celebration Memories Book Moderation Queue */}
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[#782F40]">
                      Phase 5 · Celebration Memories Book Moderation
                    </span>
                    <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      Guest &amp; Host Memories Contributions ({(activeWedding.memories || []).length})
                    </h3>
                    <p className="text-xs text-[#262626]/70">
                      All guest photo contributions require host approval before appearing publicly on your celebration website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('website')}
                    className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer"
                  >
                    Open Website Studio Memories Manager →
                  </button>
                </div>

                {(activeWedding.memories || []).length === 0 ? (
                  <div className="p-6 text-center rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/65">
                    No memories added yet. Invited guests can contribute photos on your celebration website when enabled.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {(activeWedding.memories || []).map((mem) => {
                      const status = mem.status || 'approved';
                      return (
                        <div
                          key={mem.id}
                          className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-[#262626]">{mem.title}</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : status === 'pending'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-stone-200 text-stone-700'
                                }`}
                              >
                                {status}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#262626]/65">
                              By {mem.authorName} · {mem.authorRelation || mem.createdAtDisplay}
                            </div>
                            <p className="text-xs italic text-[#262626]/85 line-clamp-2">
                              “{mem.message}”
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeWedding.id) {
                                    moderateCelebrationMemory(activeWedding.id, mem.id, 'approved');
                                    showToast(`Approved memory "${mem.title}" for public display.`);
                                  }
                                }}
                                className="px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {status !== 'hidden' && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeWedding.id) {
                                    moderateCelebrationMemory(activeWedding.id, mem.id, 'hidden');
                                    showToast(`Hid memory "${mem.title}".`);
                                  }
                                }}
                                className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3] text-[11px] font-semibold cursor-pointer"
                              >
                                Hide
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (activeWedding.id) {
                                  deleteCelebrationMemory(activeWedding.id, mem.id);
                                  showToast(`Deleted memory "${mem.title}".`);
                                }
                              }}
                              className="p-1.5 rounded text-red-700 hover:bg-red-50 cursor-pointer"
                              title="Delete memory"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 8. SHARE WEBSITE (QR CODE, WHATSAPP, DIGITAL INVITATION CARD) */}
          {activeSection === 'share' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
                <div>
                  <span className="text-xs font-semibold text-[#782F40]">
                    Wedding Website Sharing &amp; QR Suite
                  </span>
                  <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                    Share {activeWedding.coupleNames}’s Wedding Website
                  </h2>
                  <p className="text-xs text-[#262626]/70 mt-1">
                    Note: During Step 2 Demonstration Mode, URLs and QR codes correspond to your local prototype origin. Persistent cross-device cloud sharing activates after Step 3 Firebase deployment.
                  </p>
                </div>

                {/* URL Copy & WhatsApp Share Bar */}
                <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-[#262626]/65">Complete Personalised Wedding URL</div>
                    <div className="font-mono text-sm sm:text-base font-bold text-[#782F40] break-all">
                      {fullWeddingUrl}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="px-4 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#782F40]" />
                      <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                    </button>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `With joyful hearts, we invite you to celebrate ${activeWedding.coupleNames}'s wedding on ${activeWedding.weddingDate} in ${activeWedding.city}! View our wedding story, ceremony schedule, and dream wishlist on ShagunShri (Shagun se sapno tak...): ${fullWeddingUrl}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>Share on WhatsApp</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Unique QR Code Preview & Digital Wedding Invitation Card */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left 5 Cols: Unique QR Code */}
                  <div className="lg:col-span-5 p-6 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] text-center space-y-4">
                    <div className="text-xs font-semibold text-[#782F40]">
                      Unique Couple QR Code (/w/{activeWedding.slug})
                    </div>
                    <div
                      className="mx-auto w-56 h-56 flex items-center justify-center bg-white p-3 rounded-2xl border border-[#E4D5C3]"
                      dangerouslySetInnerHTML={{
                        __html: buildQrSvgMarkup(
                          fullWeddingUrl,
                          activeTheme.primaryColor,
                          '#FAF7F2',
                          activeTheme.accentColor
                        ),
                      }}
                    />
                    <p className="text-[11px] text-[#262626]/65">
                      Deterministically generated for <code>/w/{activeWedding.slug}</code> on ShagunShri
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const svg = buildQrSvgMarkup(
                          fullWeddingUrl,
                          activeTheme.primaryColor,
                          '#FAF7F2',
                          activeTheme.accentColor
                        );
                        downloadSvgFile(svg, `shagunshri-qr-${activeWedding.slug}.svg`);
                        showToast('Downloaded unique ShagunShri wedding QR code (.svg)!');
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-[#E4D5C3]" />
                      <span>Download QR Code (.SVG)</span>
                    </button>
                  </div>

                  {/* Right 7 Cols: Digital Wedding Invitation Card Preview & Social Share Card */}
                  <div className="lg:col-span-7 space-y-5">
                    <div
                      className="p-6 sm:p-8 rounded-2xl border-2 text-center space-y-4"
                      style={{
                        backgroundColor: activeTheme.canvasBg,
                        borderColor: activeTheme.accentColor,
                      }}
                    >
                      <div className="text-[11px] uppercase tracking-[0.2em] font-semibold" style={{ color: activeTheme.primaryColor }}>
                        ShagunShri · Digital Invitation Card Preview
                      </div>
                      <h3 className="font-serif-luxury text-4xl font-bold text-[#262626]">
                        {activeWedding.coupleNames}
                      </h3>
                      <div className="text-xs font-semibold" style={{ color: activeTheme.primaryColor }}>
                        {activeWedding.weddingDate} · {activeWedding.city}
                      </div>
                      <p className="text-xs text-[#262626]/75 max-w-md mx-auto italic">
                        “{activeWedding.welcomeNote}”
                      </p>
                      <div className="inline-block p-2.5 rounded-xl bg-white border border-[#E4D5C3]">
                        <div className="font-mono text-xs font-bold" style={{ color: activeTheme.primaryColor }}>
                          {fullWeddingUrl}
                        </div>
                      </div>
                      <div className="text-[11px] text-[#262626]/65">
                        Theme: {activeTheme.name} · Crafted with ShagunShri (<em className="font-serif-luxury font-semibold text-[13px] text-[#9C6A2C]">Shagun se sapno tak...</em>)
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadInvitationCard}
                      className="w-full py-3 px-5 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4 text-[#B89A5E]" />
                      <span>Download Printable Invitation Card with QR Code (.SVG)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. SHAGUNSHRI SECURE QR LOCK & PAYMENT SECURITY */}
          {activeSection === 'verification' && (
            <SecureQrLockStudio onNotify={showToast} />
          )}

          {/* 10. ACCOUNT SETTINGS (PRIVACY & WEBSITE VISIBILITY) */}
          {activeSection === 'settings' && (
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Privacy, Visibility &amp; Tenant Controls
                </span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                  Privacy &amp; Website Visibility Settings
                </h2>
                <p className="text-xs text-[#262626]/70 mt-1">
                  Private account details remain separate from public wedding website documents. Note that true access restriction requires Step 3 server-side and Firestore security rules enforcement.
                </p>
              </div>

              {/* Three Website Visibility Options */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    id: 'public' as WebsiteVisibilityType,
                    title: 'Public',
                    desc: 'Anyone with your /w/slug URL can view the published website.',
                    icon: Globe,
                  },
                  {
                    id: 'unlisted' as WebsiteVisibilityType,
                    title: 'Unlisted',
                    desc: 'Accessible via your unique link but excluded from discovery and search indexing (noindex).',
                    icon: EyeOff,
                  },
                  {
                    id: 'private' as WebsiteVisibilityType,
                    title: 'Private',
                    desc: 'Only authorised wedding owners and co-owners can access the website.',
                    icon: Lock,
                  },
                ].map((vis) => {
                  const Icon = vis.icon;
                  const isSelected = (activeWedding.privacy?.visibility || 'public') === vis.id;
                  return (
                    <button
                      key={vis.id}
                      type="button"
                      onClick={() => {
                        if (!activeWedding.id) return;
                        updatePrivacySettings(activeWedding.id, { visibility: vis.id });
                        showToast(`Updated website visibility to "${vis.title}"`);
                      }}
                      className={`p-4 rounded-xl border text-left space-y-1.5 cursor-pointer ${
                        isSelected
                          ? 'border-[#782F40] bg-[#782F40]/5'
                          : 'border-[#E4D5C3] bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif-luxury text-xl font-bold">{vis.title}</span>
                        <Icon className="w-4 h-4 text-[#782F40]" />
                      </div>
                      <p className="text-xs text-[#262626]/70 leading-relaxed">{vis.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* Granular Privacy Toggles */}
              <div className="space-y-3">
                {[
                  {
                    key: 'hideVenue',
                    label: 'Hide wedding venue on public website',
                    val: Boolean(activeWedding.privacy?.hideVenue),
                  },
                  {
                    key: 'hideTargetAmounts',
                    label: 'Hide gift target amounts publicly',
                    val: Boolean(activeWedding.privacy?.hideTargetAmounts),
                  },
                  {
                    key: 'hideContributionProgress',
                    label: 'Hide contribution progress bars publicly',
                    val: Boolean(activeWedding.privacy?.hideContributionProgress),
                  },
                  {
                    key: 'hideContributorNamesPublicly',
                    label: 'Hide contributor names publicly on blessings wall',
                    val: Boolean(activeWedding.privacy?.hideContributorNamesPublicly),
                  },
                  {
                    key: 'disableGuestbook',
                    label: 'Disable public digital guestbook',
                    val: Boolean(activeWedding.privacy?.disableGuestbook),
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-medium cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={item.val}
                      onChange={(e) =>
                        activeWedding.id &&
                        updatePrivacySettings(activeWedding.id, {
                          [item.key]: e.target.checked,
                        })
                      }
                    />
                  </label>
                ))}
              </div>

              {/* Unpublish, Account Deletion Request & Demo Reset */}
              <div className="pt-4 border-t border-[#E4D5C3] flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {activeWedding.id && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextStatus =
                          activeWedding.publicationStatus === 'published' ? 'unpublished' : 'published';
                        const res = setPublicationStatus(activeWedding.id!, nextStatus);
                        if (!res.success && res.requiresUpgrade) {
                          setUpgradeModalReason(res.error);
                          setUpgradeModalOpen(true);
                          return;
                        }
                        showToast(
                          res.success
                            ? nextStatus === 'unpublished'
                              ? 'Website unpublished.'
                              : 'Website published live!'
                            : res.error || 'Could not update publication status.'
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                    >
                      {activeWedding.publicationStatus === 'published'
                        ? 'Unpublish Website'
                        : activeWedding.publicationStatus === 'draft'
                        ? 'Publish Website'
                        : 'Republish Website'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (!activeWedding.id) return;
                      updatePrivacySettings(activeWedding.id, {
                        deletionRequested: true,
                        deletionRequestedAt: new Date().toLocaleTimeString('en-IN'),
                      });
                      showToast('Account deletion request recorded for this demonstration tenant.');
                    }}
                    className="px-4 py-2 rounded-lg bg-red-50 text-red-800 border border-red-200 text-xs font-semibold cursor-pointer"
                  >
                    {activeWedding.privacy?.deletionRequested
                      ? 'Deletion Requested ✓'
                      : 'Request Account Deletion'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    resetAllDemoTenants();
                    showToast('Reset all 3 fictional couple tenants to their initial demonstration state.');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold text-[#262626]/70 hover:text-[#262626] cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Demo Tenants</span>
                </button>
              </div>
            </div>
          )}

          {/* 11. DIGITAL WEDDING CARD STUDIO */}
          {activeSection === 'card-studio' && (
            <WeddingCardStudio
              onOpenPublicWeddingWebsite={onOpenPublicWeddingPage}
              onOpenWebInvitationCard={onOpenWebInvitationCard}
              onNotify={showToast}
            />
          )}
      </main>

      <FullScreenWebsitePreviewModal
        isOpen={Boolean(dashboardPreviewWedding)}
        onClose={() => setDashboardPreviewWedding(null)}
        previewData={dashboardPreviewWedding || activeDraft || activeWedding}
      />

      <UpgradeToPublishModal
        isOpen={upgradeModalOpen}
        wedding={activeWedding}
        reasonMessage={upgradeModalReason}
        onClose={() => setUpgradeModalOpen(false)}
        onPublished={(published) => {
          setUpgradeModalOpen(false);
          showToast(
            published
              ? `Published /w/${published.slug} live after upgrade activation.`
              : 'Membership upgraded and website published live.'
          );
        }}
      />
    </div>
  );
};
