import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Heart,
  Gift,
  CheckCircle2,
  Sparkles,
  X,
  Info,
  Clock,
  Lock,
  EyeOff,
  Maximize2,
  MessageSquareHeart,
  LayoutDashboard,
  Share2,
  ShieldAlert,
  ExternalLink,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import {
  DemoWeddingData,
  WishlistGoal,
  GuestBlessing,
  WEDDING_THEMES,
  WeddingThemeSpec,
  PRESET_SHAGUN_AMOUNTS,
  calculateShagunBreakdown,
  formatInr,
  resolveWeddingTheme,
  ContributionRecord,
} from '../data/shagunlyData';
import { useTenant, ContentReportItem } from '../context/TenantContext';
import { getDynamicWeddingUrl, getDynamicCelebrationUrl } from '../utils/slugEngine';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { OptimizedPicture } from './OptimizedPicture';
import { generateSvgQrCodeDataUrl } from '../utils/qrCodeGenerator';

interface DemoWeddingViewProps {
  demoData: DemoWeddingData;
  onAddSimulatedBlessing?: (goalId: string, blessing: GuestBlessing) => void;
  onSelectTheme?: (themeId: string) => void;
  onOpenCreateStudio: () => void;
  onOpenDashboard?: () => void;
  onSwitchCoupleSlug?: (slug: string) => void;
}

/**
 * Theme-specific decorative SVG ornament header/divider
 */
const ThemeOrnamentMotif: React.FC<{
  styleType: WeddingThemeSpec['ornamentStyle'];
  primaryColor: string;
  accentColor: string;
  secondaryAccentColor?: string;
  festiveMoodTag?: string;
}> = ({ styleType, primaryColor, accentColor, secondaryAccentColor, festiveMoodTag }) => {
  const secondary = secondaryAccentColor || accentColor;

  if (styleType === 'minimal-hairline') {
    return (
      <div className="flex items-center gap-3 py-1">
        <span
          className="w-10 h-1 rounded-full"
          style={{ background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})` }}
        />
        <span
          className="text-[11px] uppercase tracking-[0.22em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Jodhpur Cobalt & Desert Terracotta'}
        </span>
      </div>
    );
  }

  if (styleType === 'floral-lotus') {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 4C13 10 9 14 9 19C9 22.866 12.134 26 16 26C19.866 26 23 22.866 23 19C23 14 19 10 16 4Z"
            stroke={primaryColor}
            strokeWidth="1.6"
            fill={primaryColor}
            fillOpacity="0.22"
          />
          <path
            d="M16 26C10 26 4 21 4 15C8 15 12 18 16 26ZM16 26C22 26 28 21 28 15C24 15 20 18 16 26Z"
            stroke={accentColor}
            strokeWidth="1.5"
            fill={accentColor}
            fillOpacity="0.18"
          />
        </svg>
        <span
          className="text-xs italic font-serif-luxury font-bold tracking-wide"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Jaipur Gulabi & Bougainvillea'}
        </span>
      </div>
    );
  }

  if (styleType === 'marigold-toran') {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="10" fill={accentColor} fillOpacity="0.3" stroke={primaryColor} strokeWidth="1.6" />
          <circle cx="16" cy="16" r="5" fill={primaryColor} />
          <path d="M16 2V6M16 26V30M2 16H6M26 16H30M6 6L9 9M23 23L26 26M26 6L23 9M9 23L6 26" stroke={secondary} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span
          className="text-xs uppercase tracking-[0.18em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Haldi Sunshine & Marigold Utsav'}
        </span>
      </div>
    );
  }

  if (styleType === 'botanical-sage') {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path d="M6 26C12 20 18 14 26 6" stroke={primaryColor} strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M14 18C10 17 8 13 11 10C14 10 16 14 14 18ZM20 12C21 8 25 6 27 9C26 12 22 14 20 12Z"
            fill={primaryColor}
            fillOpacity="0.3"
            stroke={accentColor}
            strokeWidth="1.3"
          />
        </svg>
        <span
          className="text-xs uppercase tracking-[0.18em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Mehendi Forest & Peacock Emerald'}
        </span>
      </div>
    );
  }

  if (styleType === 'peacock-mehendi') {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 4C10 9 7 15 10 22C12 26 20 26 22 22C25 15 22 9 16 4Z"
            fill={primaryColor}
            fillOpacity="0.22"
            stroke={primaryColor}
            strokeWidth="1.6"
          />
          <circle cx="16" cy="16" r="4" fill={accentColor} />
          <circle cx="16" cy="16" r="1.8" fill={secondary} />
        </svg>
        <span
          className="text-xs uppercase tracking-[0.18em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Banarasi Peacock & Magenta Silk'}
        </span>
      </div>
    );
  }

  if (styleType === 'celestial-sangeet') {
    return (
      <div
        className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-md border"
        style={{ borderColor: accentColor, backgroundColor: 'rgba(251, 191, 36, 0.12)' }}
      >
        <Sparkles className="w-4 h-4" style={{ color: accentColor }} />
        <span
          className="text-[11px] uppercase tracking-[0.22em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Starlit Sangeet Sapphire'}
        </span>
        <Sparkles className="w-4 h-4" style={{ color: secondary }} />
      </div>
    );
  }

  if (styleType === 'champagne-monogram') {
    return (
      <div
        className="inline-flex items-center gap-2.5 px-3.5 py-1 border-y-2"
        style={{ borderColor: accentColor }}
      >
        <span className="w-2 h-2 rotate-45" style={{ backgroundColor: accentColor }} />
        <span
          className="text-[11px] uppercase tracking-[0.22em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Kesar Champagne & Paithani Plum'}
        </span>
        <span className="w-2 h-2 rotate-45" style={{ backgroundColor: primaryColor }} />
      </div>
    );
  }

  // Default: heritage-jharokha (Royal Heritage Sindoor)
  return (
    <div className="flex items-center gap-2.5 py-1">
      <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
        <path
          d="M4 26V14C4 8.5 10 4 16 4C22 4 28 8.5 28 14V26H4Z"
          stroke={accentColor}
          strokeWidth="1.8"
          fill={accentColor}
          fillOpacity="0.16"
        />
        <path d="M16 8L20 15L16 22L12 15L16 8Z" fill={primaryColor} />
      </svg>
      <span
        className="text-xs uppercase tracking-[0.18em] font-bold"
        style={{ color: primaryColor }}
      >
        {festiveMoodTag || 'Shubh Vivah · Royal Heritage Sindoor'}
      </span>
    </div>
  );
};

function computeWeddingCountdown(
  weddingDateIso?: string,
  weddingDateStr?: string,
  countdownSuffix = 'Until The Celebration'
) {
  const targetStr = weddingDateIso || weddingDateStr || '2027-02-14';
  const parsed = new Date(targetStr);
  const now = new Date();
  const diffMs = parsed.getTime() - now.getTime();
  if (isNaN(parsed.getTime()) || diffMs <= 0) {
    return { days: 80, hours: 14, label: `80 Days · 14 Hours ${countdownSuffix}` };
  }
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  return { days, hours, label: `${days} Days · ${hours} Hours ${countdownSuffix}` };
}

export const DemoWeddingView: React.FC<DemoWeddingViewProps> = ({
  demoData,
  onSelectTheme,
  onOpenCreateStudio,
  onOpenDashboard,
  onSwitchCoupleSlug,
}) => {
  const {
    weddings,
    reportGuestDirectUpiContribution,
    getUserMembershipForWedding,
    addGuestbookEntry,
    updateThemeConfig,
    setPublicationStatus,
    submitContentReport,
    secureQrStateByWedding,
    secureQrFetchStatusByWedding,
    refreshSecureQrState,
  } = useTenant();

  const weddingIdKey = demoData.id || 'wedding_aarav_ananya';
  const secureQrState = secureQrStateByWedding[weddingIdKey] || null;
  const secureQrStatus = secureQrFetchStatusByWedding[weddingIdKey] || 'idle';
  const hasVerifiedActiveQr =
    secureQrStatus === 'verified' &&
    Boolean(secureQrState) &&
    !secureQrState!.giftingFrozen &&
    Boolean(secureQrState!.activeConfig?.upiId);
  const isGiftingFrozen = Boolean(secureQrState?.giftingFrozen);
  const isPaymentBlocked = !hasVerifiedActiveQr;

  const [isVerifyingModalSecurity, setIsVerifyingModalSecurity] = useState<boolean>(false);
  const [modalSecurityError, setModalSecurityError] = useState<string | null>(null);

  useEffect(() => {
    void refreshSecureQrState(weddingIdKey);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshSecureQrState(weddingIdKey);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [weddingIdKey]);

  const hostMembership = getUserMembershipForWedding(weddingIdKey);

  const [selectedGoal, setSelectedGoal] = useState<WishlistGoal | null>(null);
  const [isDirectUpiShagunModal, setIsDirectUpiShagunModal] = useState<boolean>(false);
  const [giftAmount, setGiftAmount] = useState<number>(2101);
  const [guestName, setGuestName] = useState<string>('');
  const [guestRelation, setGuestRelation] = useState<string>('Family & Well-Wisher');
  const [guestMessage, setGuestMessage] = useState<string>('');
  const [upiRefInput, setUpiRefInput] = useState<string>('');
  const [isAnonymousGift, setIsAnonymousGift] = useState<boolean>(false);
  const [contributionReceipt, setContributionReceipt] = useState<ContributionRecord | null>(null);

  // Lightbox state for photo gallery
  const [lightboxPhoto, setLightboxPhoto] = useState<{ url: string; caption: string; eventTag: string } | null>(
    null
  );

  // Digital Guestbook standalone wish modal
  const [guestbookModalOpen, setGuestbookModalOpen] = useState<boolean>(false);
  const [wishGuestName, setWishGuestName] = useState<string>('');
  const [wishRelation, setWishRelation] = useState<string>('Wedding Guest');
  const [wishMessage, setWishMessage] = useState<string>('');
  const [wishSubmittedNotice, setWishSubmittedNotice] = useState<string | null>(null);

  // Private mode owner bypass toggle in demonstration mode
  const [demoOwnerBypassPrivate, setDemoOwnerBypassPrivate] = useState<boolean>(false);

  // Content Reporting Modal State (Step 3 Section 17)
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportEmail, setReportEmail] = useState<string>('');
  const [reportReasonCategory, setReportReasonCategory] = useState<
    ContentReportItem['reasonCategory']
  >('Inappropriate imagery');
  const [reportDescription, setReportDescription] = useState<string>('');
  const [reportSubmittedMsg, setReportSubmittedMsg] = useState<string | null>(null);

  const activeTheme: WeddingThemeSpec = resolveWeddingTheme(
    demoData.themeConfig?.themeId || demoData.themeId
  );

  // Prefer the vibrant theme palette whenever the active theme matches or has default legacy colors
  const isLegacyMutedColor =
    demoData.themeConfig?.primaryColor === '#782F40' ||
    demoData.themeConfig?.primaryColor === '#8E3B4E' ||
    demoData.themeConfig?.primaryColor === '#365341' ||
    demoData.themeConfig?.primaryColor === '#262626' ||
    demoData.themeConfig?.primaryColor === '#6B4F2A';

  const primaryColor =
    !demoData.themeConfig?.primaryColor || isLegacyMutedColor
      ? activeTheme.primaryColor
      : demoData.themeConfig.primaryColor;
  const accentColor =
    !demoData.themeConfig?.accentColor || isLegacyMutedColor
      ? activeTheme.accentColor
      : demoData.themeConfig.accentColor;
  const secondaryAccentColor = activeTheme.secondaryAccentColor || accentColor;
  const canvasBg =
    !demoData.themeConfig?.canvasBg || isLegacyMutedColor
      ? activeTheme.canvasBg
      : demoData.themeConfig.canvasBg;
  const heroBannerGradient =
    activeTheme.heroBannerGradient ||
    `linear-gradient(135deg, ${canvasBg} 0%, ${activeTheme.surfaceBg} 100%)`;
  const coverLayout = demoData.themeConfig?.coverLayout || activeTheme.defaultCoverLayout;
  const fontPairing = demoData.themeConfig?.fontPairing || activeTheme.defaultFontPairing;
  const animationsEnabled = demoData.themeConfig?.animationsEnabled ?? true;

  const sectionVisibility = demoData.themeConfig?.sectionVisibility || {
    story: true,
    milestones: true,
    wishlist: true,
    events: true,
    gallery: true,
    guestbook: true,
    thankYou: true,
  };

  const privacy = demoData.privacy || {
    visibility: 'public',
    hideVenue: false,
    hideTargetAmounts: false,
    hideContributionProgress: false,
    hideContributorNamesPublicly: false,
    disableGuestbook: false,
    guestbookModerationEnabled: false,
    deletionRequested: false,
  };

  const activeWishlist = demoData.wishlist.filter((g) => g.isActive !== false);
  const totalTarget = activeWishlist.reduce((sum, g) => sum + g.targetAmount, 0);
  const totalRaised = activeWishlist.reduce((sum, g) => sum + g.raisedAmount, 0);
  const totalContributors = activeWishlist.reduce((sum, g) => sum + g.contributorsCount, 0);
  const overallProgressPercent =
    totalTarget > 0 ? Math.min(100, Math.round((totalRaised / totalTarget) * 100)) : 0;

  const activeProfile = getCelebrationProfile(demoData.celebrationCategory);
  const routePrefix = activeProfile.slug === 'wedding' ? 'w' : 'c';
  const hasSecondPartner = Boolean(demoData.partnerTwo && demoData.partnerTwo.trim());

  const countdown = computeWeddingCountdown(
    demoData.weddingDateIso,
    demoData.weddingDate,
    activeProfile.countdownSuffix
  );
  const dynamicWeddingUrl =
    routePrefix === 'c'
      ? getDynamicCelebrationUrl(demoData.slug, 'c')
      : getDynamicWeddingUrl(demoData.slug);

  const approvedGuestbookEntries = (demoData.guestbook || []).filter(
    (entry) => entry.status === 'approved'
  );

  const handleThemeSwitch = (themeId: string) => {
    if (demoData.id) {
      const spec = resolveWeddingTheme(themeId);
      updateThemeConfig(
        demoData.id,
        {
          themeId: spec.id,
          primaryColor: spec.primaryColor,
          accentColor: spec.accentColor,
          canvasBg: spec.canvasBg,
          coverLayout: spec.defaultCoverLayout,
          fontPairing: spec.defaultFontPairing,
        },
        spec.id
      );
    }
    if (onSelectTheme) onSelectTheme(themeId);
  };

  const openContributionSimulator = async (
    goal: WishlistGoal | null,
    presetAmt?: number,
    directShagun = false
  ) => {
    setModalSecurityError(null);
    setIsVerifyingModalSecurity(true);
    if (directShagun) {
      setIsDirectUpiShagunModal(true);
      setSelectedGoal({
        id: 'direct-upi-shagun',
        title: `Direct UPI Shagun for ${demoData.coupleNames}`,
        category: 'Direct UPI Shagun',
        description:
          '100% of your Shagun blessing goes directly to the celebration host’s own UPI account with 0% platform commission.',
        coupleNote: 'Thank you for showering us with your love and blessings!',
        targetAmount: 0,
        raisedAmount: 0,
        contributorsCount: 0,
        image: demoData.coupleImage,
        suggestedAmounts: [501, 1001, 2101, 5001],
      });
    } else if (goal) {
      setIsDirectUpiShagunModal(false);
      setSelectedGoal(goal);
    }
    setGiftAmount(presetAmt || PRESET_SHAGUN_AMOUNTS[2]);
    setGuestName('');
    setGuestRelation('Family & Well-Wisher');
    setGuestMessage('');
    setUpiRefInput('');
    setIsAnonymousGift(false);
    setContributionReceipt(null);

    const latest = await refreshSecureQrState(weddingIdKey);
    if (!latest || latest.giftingFrozen || !latest.activeConfig?.upiId) {
      setModalSecurityError(
        latest?.freezeReason ||
          'Payment destination could not be verified or gifting is currently paused by ShagunShri Secure QR Lock.'
      );
    }
    setIsVerifyingModalSecurity(false);
  };

  const handleSimulateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal || isPaymentBlocked) return;

    setIsVerifyingModalSecurity(true);
    setModalSecurityError(null);
    const latest = await refreshSecureQrState(weddingIdKey);
    setIsVerifyingModalSecurity(false);
    if (!latest || latest.giftingFrozen || !latest.activeConfig?.upiId) {
      setModalSecurityError(
        latest?.freezeReason ||
          'Direct UPI gifting is paused or payment security state could not be re-verified. Submission blocked.'
      );
      return;
    }

    const record = reportGuestDirectUpiContribution({
      weddingId: weddingIdKey,
      goalId: isDirectUpiShagunModal ? 'direct-upi-shagun' : selectedGoal.id,
      giftAmountInr: giftAmount,
      contributorName: guestName.trim() || `${demoData.coupleNames}’s Well-Wisher`,
      relation: guestRelation.trim() || 'Celebration Guest',
      blessingMessage:
        guestMessage.trim() ||
        `Wishing ${demoData.coupleNames} a lifetime of joy, harmony, and cherished memories!`,
      isAnonymous: isAnonymousGift,
      upiTransactionRef: upiRefInput.trim(),
      contributionMode: isDirectUpiShagunModal ? 'direct_upi_shagun' : 'wishlist_goal_upi',
    });

    setContributionReceipt(record);
  };

  const handleLeaveGuestbookWish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishGuestName.trim() || !wishMessage.trim()) return;
    const entry = addGuestbookEntry(
      demoData.id || 'wedding_aarav_ananya',
      wishGuestName,
      wishRelation,
      wishMessage
    );
    setWishGuestName('');
    setWishMessage('');
    setWishSubmittedNotice(
      entry.status === 'pending'
        ? 'Your blessing has been submitted and is awaiting host moderation!'
        : 'Thank you! Your blessing has been posted to the digital guestbook.'
    );
    setTimeout(() => {
      setWishSubmittedNotice(null);
      setGuestbookModalOpen(false);
    }, 2800);
  };

  const feeBreakdown = calculateShagunBreakdown(giftAmount, 0);
  // Strict Fail-Closed Authoritative Secure QR Lock Configuration (NEVER falls back to unverified cached UPI IDs)
  const lockedUpiId = hasVerifiedActiveQr ? secureQrState!.activeConfig!.upiId : '';
  const lockedRecipientName = hasVerifiedActiveQr
    ? secureQrState!.activeConfig!.recipientName
    : '';
  const demoUpiId = lockedUpiId;
  const demoUpiQrDataUrl =
    !hasVerifiedActiveQr || !lockedUpiId
      ? ''
      : generateSvgQrCodeDataUrl(
          `upi://pay?pa=${lockedUpiId}&pn=${encodeURIComponent(
            lockedRecipientName
          )}&am=${giftAmount}&cu=INR&tn=${encodeURIComponent(
            selectedGoal?.title || 'Shagun Blessing'
          )}`,
          primaryColor,
          '#FFFFFF'
        );

  const headingFontClass =
    fontPairing === 'editorial-clean'
      ? 'font-serif-luxury tracking-tight'
      : fontPairing === 'classic-serif'
      ? 'font-serif-luxury italic'
      : 'font-serif-luxury';

  // Enforce Super Admin suspension on public wedding websites
  if (
    demoData.publicationStatus === 'suspended' ||
    demoData.accountStatus === 'suspended'
  ) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-red-200 p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="text-xs font-semibold text-red-700 uppercase tracking-wider">
            Platform Governance Notice · /{routePrefix}/{demoData.slug}
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            This Celebration Website Is Temporarily Suspended
          </h1>
          <p className="text-sm text-[#262626]/75 max-w-lg mx-auto">
            Access to <code>/{routePrefix}/{demoData.slug}</code> has been suspended by ShagunShri Super Admin
            governance. Platform administrators can restore this website from the{' '}
            <code>/super-admin</code> control panel.
          </p>
        </div>
      </div>
    );
  }

  // Check if website is unpublished or private
  if (demoData.publicationStatus === 'unpublished') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            {demoData.coupleNames}’s Celebration Website Is Currently Unpublished
          </h1>
          <p className="text-sm text-[#262626]/75 max-w-lg mx-auto">
            The host has temporarily unpublished <code>/{routePrefix}/{demoData.slug}</code>. In Demonstration Mode, you can republish it immediately below or manage it from the Host Dashboard.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {demoData.id && (
              <button
                type="button"
                onClick={() => setPublicationStatus(demoData.id!, 'published')}
                className="px-5 py-2.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] cursor-pointer"
              >
                Republish /{routePrefix}/{demoData.slug} Now
              </button>
            )}
            {onOpenDashboard && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-5 py-2.5 rounded-lg bg-[#262626] text-white text-xs font-semibold cursor-pointer"
              >
                Return to Host Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (privacy.visibility === 'private' && !demoOwnerBypassPrivate) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#782F40]/10 text-[#782F40] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-xs font-semibold text-[#782F40] uppercase tracking-wider">
            Private Celebration Website · /{routePrefix}/{demoData.slug}
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            {demoData.coupleNames}’s Celebration Page Is Private
          </h1>
          <p className="text-sm text-[#262626]/75 max-w-lg mx-auto leading-relaxed">
            This host has configured their celebration website visibility to <strong>Private</strong>. Only verified celebration owners and invited co-owners can load this page.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDemoOwnerBypassPrivate(true)}
              className="px-5 py-2.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] cursor-pointer"
            >
              Preview as Authorized Couple Owner (Demo)
            </button>
            {onOpenDashboard && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-5 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-[#262626] text-xs font-semibold cursor-pointer"
              >
                Change Visibility in Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${animationsEnabled ? 'transition-all duration-300' : ''}`}
      style={{ backgroundColor: canvasBg, color: activeTheme.textColor }}
    >
      {/* Multi-Tenant Demonstration Control Bar */}
      <div className="bg-[#262626] text-[#FAF7F2] border-b border-[#B89A5E]/40 py-2.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Sparkles className="w-4 h-4 text-[#B89A5E] shrink-0" />
            <span>
              <strong>{activeProfile.shortTag}:</strong>{' '}
              <code className="text-[#E4D5C3] font-mono">/{routePrefix}/{demoData.slug}</code>
            </span>
            {privacy.visibility === 'unlisted' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 text-[11px]">
                <EyeOff className="w-3 h-3" /> Unlisted (noindex)
              </span>
            )}
            <span className="text-[#FAF7F2]/60 hidden sm:inline">| Switch Celebration:</span>
            <div className="flex flex-wrap items-center gap-1">
              {weddings.map((w) => {
                const p = getCelebrationProfile(w.celebrationCategory);
                const wPrefix = p.slug === 'wedding' ? 'w' : 'c';
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSwitchCoupleSlug && onSwitchCoupleSlug(w.slug)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                      w.slug === demoData.slug
                        ? 'bg-[#782F40] text-white font-semibold border border-[#B89A5E]/50'
                        : 'bg-white/10 text-[#FAF7F2]/80 hover:bg-white/20'
                    }`}
                  >
                    {w.coupleNames} (/{wPrefix}/{w.slug})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Switcher & Dashboard Button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-white/10 p-1 rounded-lg flex-wrap">
              {WEDDING_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleThemeSwitch(theme.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeTheme.id === theme.id
                      ? 'bg-[#B89A5E] text-[#262626] font-semibold'
                      : 'text-[#FAF7F2]/80 hover:text-white'
                  }`}
                >
                  {theme.name}
                </button>
              ))}
            </div>

            {onOpenDashboard && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-3 py-1.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold border border-[#B89A5E]/40 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#E4D5C3]" />
                <span>Manage in Dashboard</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Festive Top Ribbon Accent */}
      <div
        className="h-2 w-full"
        style={{
          background: `linear-gradient(90deg, ${primaryColor} 0%, ${accentColor} 50%, ${secondaryAccentColor} 100%)`,
        }}
      />

      {/* SECTION 1: WEDDING COVER (3 Distinct Cover Architectures with Vibrant Festive Gradients) */}
      <section
        className="border-b relative overflow-hidden"
        style={{
          borderColor: activeTheme.borderColor,
          background: heroBannerGradient,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14">
        {coverLayout === 'cinematic-monogram' ? (
          /* Centered Couture Monogram Layout (Champagne Luxury & Starlit Sangeet style) */
          <div
            className="rounded-3xl border-2 p-6 sm:p-12 text-center space-y-6 relative overflow-hidden shadow-sm"
            style={{
              backgroundColor: activeTheme.surfaceBg,
              borderColor: accentColor,
            }}
          >
            <div
              className="absolute inset-x-0 top-0 h-1.5"
              style={{
                background: `linear-gradient(90deg, ${primaryColor}, ${accentColor}, ${secondaryAccentColor})`,
              }}
            />
            <div className="flex justify-center">
              <ThemeOrnamentMotif
                styleType={activeTheme.ornamentStyle}
                primaryColor={primaryColor}
                accentColor={accentColor}
                secondaryAccentColor={secondaryAccentColor}
                festiveMoodTag={activeTheme.festiveMoodTag}
              />
            </div>

            <div
              className="w-16 h-16 rounded-full border-2 mx-auto flex items-center justify-center font-serif-luxury text-2xl font-bold shadow-xs"
              style={{
                borderColor: accentColor,
                color: activeTheme.isDarkTheme ? '#0F1A36' : '#FFFFFF',
                background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
              }}
            >
              {hasSecondPartner
                ? `${demoData.partnerOne[0]}&${demoData.partnerTwo[0]}`
                : demoData.partnerOne.slice(0, 2).toUpperCase()}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold tracking-widest uppercase" style={{ color: primaryColor }}>
                {activeProfile.shortTag} · {demoData.hashtag} · {demoData.weddingDate}
                {!privacy.hideVenue && ` · ${demoData.venue}`}
              </div>
              <h1 className={`${headingFontClass} text-4xl sm:text-6xl font-bold tracking-tight`}>
                {demoData.coupleNames}
              </h1>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg border text-xs font-semibold tabular-nums" style={{ borderColor: activeTheme.borderColor, color: primaryColor }}>
              <Clock className="w-3.5 h-3.5" />
              <span>{countdown.label}</span>
            </div>

            <p className="max-w-2xl mx-auto text-sm sm:text-base opacity-85 leading-relaxed">
              {demoData.welcomeNote}
            </p>

            <div className="max-w-4xl mx-auto rounded-2xl overflow-hidden border aspect-16/9" style={{ borderColor: accentColor }}>
              <OptimizedPicture
                src={demoData.heroImage || demoData.coupleImage}
                alt={`${demoData.coupleNames} ${activeProfile.shortTag.toLowerCase()} celebration`}
                className="w-full h-full object-cover"
                loading="eager"
              />
            </div>
          </div>
        ) : coverLayout === 'editorial-split' ? (
          /* Asymmetric Editorial Split Layout (Modern Minimal & Elegant Sage style) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div
                className="rounded-xl overflow-hidden border aspect-4/3"
                style={{ borderColor: activeTheme.borderColor }}
              >
                <OptimizedPicture
                  src={demoData.coupleImage}
                  alt={`${demoData.coupleNames} portrait`}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <ThemeOrnamentMotif
                styleType={activeTheme.ornamentStyle}
                primaryColor={primaryColor}
                accentColor={accentColor}
              />

              <h1 className={`${headingFontClass} text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight`}>
                {hasSecondPartner ? (
                  <>
                    {demoData.partnerOne} <br />
                    <span className="font-normal italic" style={{ color: primaryColor }}>
                      &amp;
                    </span>{' '}
                    {demoData.partnerTwo}
                  </>
                ) : (
                  demoData.coupleNames
                )}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold" style={{ color: primaryColor }}>
                <span>{demoData.weddingDate}</span>
                <span>·</span>
                <span>{privacy.hideVenue ? demoData.city : `${demoData.venue}, ${demoData.city}`}</span>
                <span>·</span>
                <span className="tabular-nums">{countdown.days} Days to Go</span>
              </div>

              <p className="text-sm sm:text-base opacity-80 leading-relaxed">
                {demoData.welcomeNote}
              </p>

              {!privacy.hideContributionProgress && (
                <div
                  className="p-5 rounded-xl border space-y-2"
                  style={{
                    backgroundColor: activeTheme.surfaceBg,
                    borderColor: activeTheme.borderColor,
                  }}
                >
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold" style={{ color: primaryColor }}>
                      {privacy.hideTargetAmounts
                        ? `${totalContributors} Loved Ones Have Sent Their Blessings`
                        : `₹${formatInr(totalRaised)} contributed across ${activeWishlist.length} dreams`}
                    </span>
                    {!privacy.hideTargetAmounts && (
                      <span className="opacity-70">{overallProgressPercent}% Funded</span>
                    )}
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden bg-black/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${overallProgressPercent}%`,
                        backgroundColor: primaryColor,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Default: Royal Arch-Framed Heritage Layout (Royal Heritage & Floral Romance style) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <ThemeOrnamentMotif
                styleType={activeTheme.ornamentStyle}
                primaryColor={primaryColor}
                accentColor={accentColor}
              />

              <div
                className="flex flex-wrap items-center gap-2 text-xs font-semibold"
                style={{ color: primaryColor }}
              >
                <span>{demoData.hashtag}</span>
                <span aria-hidden="true">·</span>
                <span>{demoData.weddingDate}</span>
                <span aria-hidden="true">·</span>
                <span>{privacy.hideVenue ? demoData.city : demoData.venue}</span>
              </div>

              <h1 className={`${headingFontClass} text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight`}>
                {demoData.coupleNames}
              </h1>

              {/* Live Wedding Countdown Strip */}
              <div
                className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl border text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: activeTheme.surfaceBg,
                  borderColor: activeTheme.borderColor,
                  color: primaryColor,
                }}
              >
                <Clock className="w-4 h-4" style={{ color: accentColor }} />
                <span>{countdown.label}</span>
              </div>

              <p className="text-sm sm:text-base opacity-85 leading-relaxed max-w-2xl">
                {demoData.welcomeNote}
              </p>

              {/* Collective Wishlist Progress Summary */}
              {!privacy.hideContributionProgress && (
                <div
                  className="p-5 sm:p-6 rounded-xl border"
                  style={{
                    backgroundColor: activeTheme.surfaceBg,
                    borderColor: activeTheme.borderColor,
                  }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <div>
                      <span className="text-xs font-medium opacity-70">
                        Collective Dream Wishlist Progress
                      </span>
                      <div
                        className="text-xl sm:text-2xl font-bold tabular-nums mt-0.5"
                        style={{ color: primaryColor }}
                      >
                        {privacy.hideTargetAmounts ? (
                          <span>{totalContributors} Blessings Received</span>
                        ) : (
                          <>
                            ₹{formatInr(totalRaised)}{' '}
                            <span className="text-sm font-normal opacity-70">
                              contributed of ₹{formatInr(totalTarget)} goal
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-xs font-semibold opacity-80 tabular-nums">
                      {totalContributors} Contributors · {overallProgressPercent}% Complete
                    </div>
                  </div>

                  <div className="w-full h-2.5 bg-[#E4D5C3]/60 rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-500 rounded-full"
                      style={{
                        width: `${overallProgressPercent}%`,
                        backgroundColor: primaryColor,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div
                className="rounded-t-[140px] rounded-b-2xl overflow-hidden border-2 p-2.5 aspect-4/3 shadow-md"
                style={{
                  borderColor: accentColor,
                  background: `linear-gradient(145deg, ${primaryColor}, ${accentColor}, ${secondaryAccentColor})`,
                }}
              >
                <div className="w-full h-full rounded-t-[132px] rounded-b-xl overflow-hidden bg-white">
                  <OptimizedPicture
                    src={demoData.coupleImage}
                    alt={`${demoData.coupleNames} wedding portrait`}
                    className="w-full h-full object-cover"
                    loading="eager"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
        </div>
      </section>

      {/* SECTION 2: OCCASION STORY & MILESTONES */}
      {sectionVisibility.story && (
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b"
          style={{ borderColor: activeTheme.borderColor }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                {activeProfile.storyKicker}
              </div>
              <h2 className={`${headingFontClass} text-3xl sm:text-4xl font-bold`}>
                {activeProfile.storyHeading}
              </h2>
              <p className="font-serif-luxury italic text-xl sm:text-2xl" style={{ color: primaryColor }}>
                “{demoData.storyExcerpt}”
              </p>
              <p className="text-sm sm:text-base opacity-80 leading-relaxed">
                {demoData.fullStory || demoData.storyExcerpt}
              </p>
            </div>

            {sectionVisibility.milestones && demoData.milestones && demoData.milestones.length > 0 && (
              <div
                className="lg:col-span-5 p-6 rounded-2xl border space-y-4"
                style={{
                  backgroundColor: activeTheme.surfaceBg,
                  borderColor: activeTheme.borderColor,
                }}
              >
                <h3 className={`${headingFontClass} text-2xl font-bold`}>
                  {activeProfile.milestonesHeading}
                </h3>
                <div className="space-y-4">
                  {demoData.milestones.map((ms) => (
                    <div
                      key={ms.id}
                      className="pb-3.5 border-b last:border-b-0 last:pb-0 space-y-1"
                      style={{ borderColor: `${activeTheme.borderColor}` }}
                    >
                      <div className="text-xs font-bold tabular-nums" style={{ color: primaryColor }}>
                        {ms.year}
                      </div>
                      <div className="text-sm font-semibold">{ms.title}</div>
                      <p className="text-xs opacity-75 leading-relaxed">{ms.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 3: DIRECT UPI GIFTING (0% COMMISSION) & DEDICATED GIFT WISHLIST (Sections 13 & 14) */}
      {sectionVisibility.wishlist && (
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b"
          style={{ borderColor: activeTheme.borderColor }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: primaryColor }}>
                <ShieldCheck className="w-4 h-4" />
                <span>100% Shagun · 0% Commission · Direct UPI Gifting</span>
              </div>
              <h2 className={`${headingFontClass} text-3xl sm:text-4xl font-bold`}>
                Dedicated Gift Wishlist &amp; Direct UPI Shagun
              </h2>
            </div>
            <p className="text-xs opacity-75 max-w-md">
              Send 100% Shagun directly to <strong>{demoData.coupleNames}</strong> via UPI QR code with{' '}
              <strong>0% commission</strong>—either as a Direct Shagun blessing or towards any Gift Wishlist item below.
            </p>
          </div>

          {/* Direct UPI Shagun Banner (Section 13 — Strict Fail-Closed Check) */}
          {isPaymentBlocked ? (
            <div className="mb-10 p-6 rounded-2xl border-2 border-red-300 bg-red-50 flex flex-col md:flex-row md:items-center justify-between gap-4 text-red-950">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-800">
                  <Lock className="w-4 h-4" />
                  <span>
                    {secureQrStatus === 'error'
                      ? 'Payment Security Verification Unavailable (Fail-Closed)'
                      : isGiftingFrozen
                      ? 'Direct UPI Gifting & Wishlist Contributions Frozen (Secure QR Lock)'
                      : 'Direct UPI Gifting Verification Required'}
                  </span>
                </div>
                <h3 className="font-serif-luxury text-2xl font-bold text-red-950">
                  Digital Shagun &amp; Wishlist Payments Temporarily Paused
                </h3>
                <p className="text-xs sm:text-sm text-red-900/90 max-w-2xl">
                  {secureQrStatus === 'error'
                    ? 'Unable to verify the latest payment security status with the server. For guest safety, cached UPI QR codes are never served when live verification is unavailable.'
                    : secureQrState?.freezeReason ||
                      'For guest and host protection, the recipient UPI QR code is hidden and monetary contributions are paused during an active security freeze or 24-hour cooling period.'}
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-xl bg-white border border-red-300 text-xs font-bold text-red-800 inline-flex items-center gap-2 shrink-0">
                <Lock className="w-4 h-4" />
                <span>UPI QR Hidden &amp; Gifting Paused</span>
              </div>
            </div>
          ) : (
            <div
              className="mb-10 p-6 rounded-2xl border-2 flex flex-col md:flex-row md:items-center justify-between gap-6"
              style={{
                backgroundColor: activeTheme.surfaceBg,
                borderColor: accentColor,
              }}
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                  <QrCode className="w-4 h-4" />
                  <span>Direct UPI Shagun Envelope · 0% Commission</span>
                </div>
                <h3 className={`${headingFontClass} text-2xl font-bold`}>
                  Prefer Sending a Traditional Shagun Blessing Directly?
                </h3>
                <p className="text-xs sm:text-sm opacity-80 max-w-2xl">
                  Scan {demoData.coupleNames}’s direct UPI QR code (<code>{demoUpiId}</code>) to send any auspicious Shagun amount (₹501, ₹1,001, ₹2,101, ₹5,001) with zero platform fee, and record your blessing note for their Digital Bahi-Khata.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {PRESET_SHAGUN_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => openContributionSimulator(null, amt, true)}
                    className="px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer tabular-nums hover:opacity-90"
                    style={{
                      borderColor: activeTheme.borderColor,
                      backgroundColor: canvasBg,
                    }}
                  >
                    ₹{formatInr(amt)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => openContributionSimulator(null, 2101, true)}
                  className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white cursor-pointer flex items-center gap-2 shadow-xs"
                  style={{ backgroundColor: primaryColor }}
                >
                  <QrCode className="w-4 h-4" style={{ color: accentColor }} />
                  <span>Send Direct UPI Shagun</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {activeWishlist.map((goal) => {
              const percent =
                goal.targetAmount > 0
                  ? Math.min(100, Math.round((goal.raisedAmount / goal.targetAmount) * 100))
                  : 0;
              const pendingAmt = goal.pendingReportedAmount || 0;
              const isFulfilled = Boolean(goal.isFulfilled) || goal.raisedAmount >= goal.targetAmount;
              const remainingAmt = Math.max(0, goal.targetAmount - goal.raisedAmount);
              const hideTarget = privacy.hideTargetAmounts || goal.hideTargetPublicly;
              const hideProgress = privacy.hideContributionProgress || goal.hideProgressPublicly;

              return (
                <article
                  key={goal.id}
                  className="rounded-2xl border overflow-hidden flex flex-col justify-between transition-all relative"
                  style={{
                    backgroundColor: activeTheme.surfaceBg,
                    borderColor: isFulfilled ? '#10B981' : activeTheme.borderColor,
                  }}
                >
                  <div>
                    <div
                      className="relative aspect-4/3 w-full overflow-hidden border-b"
                      style={{ borderColor: activeTheme.borderColor }}
                    >
                      <OptimizedPicture
                        src={goal.image}
                        alt={goal.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className="px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-semibold backdrop-blur-xs">
                          0% Commission · Direct UPI
                        </span>
                        {isFulfilled && (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Fulfilled Goal</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs opacity-75">
                        <span className="font-semibold" style={{ color: primaryColor }}>
                          {goal.category}
                        </span>
                        <span className="tabular-nums">
                          {goal.contributorsCount} confirmed
                          {goal.pendingContributorsCount
                            ? ` · ${goal.pendingContributorsCount} pending verification`
                            : ''}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <h3 className={`${headingFontClass} text-2xl font-bold`}>
                          {goal.title}
                        </h3>
                        {goal.externalProductUrl && (
                          <a
                            href={goal.externalProductUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 hover:opacity-80"
                            style={{
                              borderColor: activeTheme.borderColor,
                              color: primaryColor,
                            }}
                            title="View external product reference"
                          >
                            <span>Product Ref</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <p className="text-sm opacity-80 leading-relaxed">
                        {goal.description}
                      </p>

                      {goal.coupleNote && (
                        <p className="text-xs italic pt-1" style={{ color: primaryColor }}>
                          Note from {demoData.coupleNames}: “{goal.coupleNote}”
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-6 pt-0 space-y-4">
                    {!hideProgress && (
                      <div className="space-y-1.5">
                        <div className="flex items-baseline justify-between text-xs tabular-nums">
                          <div>
                            <span className="font-bold text-sm" style={{ color: primaryColor }}>
                              ₹{formatInr(goal.raisedAmount)} confirmed
                            </span>
                            {pendingAmt > 0 && (
                              <span className="ml-2 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                + ₹{formatInr(pendingAmt)} pending Bahi-Khata check
                              </span>
                            )}
                          </div>
                          {!hideTarget && (
                            <span className="opacity-70">
                              Target: ₹{formatInr(goal.targetAmount)} ({percent}%)
                            </span>
                          )}
                        </div>
                        <div className="w-full h-2.5 bg-[#E4D5C3]/50 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${percent}%`,
                              backgroundColor: isFulfilled ? '#059669' : primaryColor,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {isPaymentBlocked ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-3 px-4 rounded-lg text-xs sm:text-sm font-semibold bg-red-100 text-red-900 border border-red-300 flex items-center justify-center gap-2 cursor-not-allowed"
                      >
                        <Lock className="w-4 h-4 text-red-700" />
                        <span>
                          {secureQrStatus === 'error'
                            ? 'Wishlist Contributions Paused (Verification Unavailable)'
                            : 'Wishlist Contributions Paused (Gifting Frozen)'}
                        </span>
                      </button>
                    ) : (
                      <>
                        {/* Preset Partial & Full Gift Amount Quick Buttons */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {PRESET_SHAGUN_AMOUNTS.map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => openContributionSimulator(goal, amt, false)}
                              className="px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer tabular-nums hover:opacity-90"
                              style={{
                                borderColor: activeTheme.borderColor,
                                backgroundColor: canvasBg,
                              }}
                            >
                              + ₹{formatInr(amt)}
                            </button>
                          ))}
                          {!isFulfilled && remainingAmt > 0 && (
                            <button
                              type="button"
                              onClick={() => openContributionSimulator(goal, remainingAmt, false)}
                              className="px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer tabular-nums"
                              style={{
                                borderColor: primaryColor,
                                color: primaryColor,
                                backgroundColor: canvasBg,
                              }}
                            >
                              Fulfil Remaining (₹{formatInr(remainingAmt)})
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => openContributionSimulator(goal, undefined, false)}
                          className="w-full py-3 px-4 rounded-lg text-xs sm:text-sm font-semibold text-white transition-opacity hover:opacity-95 cursor-pointer flex items-center justify-center gap-2"
                          style={{ backgroundColor: isFulfilled ? '#059669' : primaryColor }}
                        >
                          <Gift className="w-4 h-4" style={{ color: accentColor }} />
                          <span>
                            {isFulfilled
                              ? 'Goal Fulfilled · Send Additional UPI Blessing'
                              : 'Contribute via Direct UPI (0% Commission)'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 4: PHOTO GALLERY WITH FULLSCREEN PREVIEW */}
      {sectionVisibility.gallery && demoData.gallery && demoData.gallery.length > 0 && (
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b"
          style={{ borderColor: activeTheme.borderColor }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                Celebration Memories
              </p>
              <h2 className={`${headingFontClass} text-3xl sm:text-4xl font-bold mt-1`}>
                Photo Gallery
              </h2>
            </div>
            <span className="text-xs opacity-70">Click any photograph for fullscreen view</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {demoData.gallery.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="group rounded-2xl border overflow-hidden text-left cursor-pointer transition-all"
                style={{
                  backgroundColor: activeTheme.surfaceBg,
                  borderColor: activeTheme.borderColor,
                }}
              >
                <div className="relative aspect-4/3 overflow-hidden">
                  <OptimizedPicture
                    src={photo.url}
                    alt={photo.caption}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="p-3.5 space-y-0.5">
                  <div className="text-[11px] font-semibold" style={{ color: primaryColor }}>
                    {photo.eventTag}
                  </div>
                  <div className="text-xs font-medium truncate">{photo.caption}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 5: CELEBRATION ITINERARY & DIGITAL GUESTBOOK */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left 5 Cols: Celebration Events Schedule */}
          {sectionVisibility.events && (
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                  Celebration Schedule
                </p>
                <h2 className={`${headingFontClass} text-3xl font-bold mt-1`}>
                  {activeProfile.slug === 'wedding' ? 'Wedding Festivities' : `${activeProfile.shortTag} Events`}
                </h2>
              </div>

              <div className="space-y-4">
                {demoData.events.map((evt, index) => (
                  <div
                    key={evt.id}
                    className="p-5 rounded-xl border space-y-2"
                    style={{
                      backgroundColor: activeTheme.surfaceBg,
                      borderColor: activeTheme.borderColor,
                    }}
                  >
                    <div className="text-xs font-semibold" style={{ color: primaryColor }}>
                      0{index + 1}. {evt.date} · {evt.time}
                    </div>
                    <h3 className={`${headingFontClass} text-xl font-bold`}>
                      {evt.title}
                    </h3>
                    <p className="text-xs opacity-75 leading-relaxed">
                      {evt.description}
                    </p>
                    <div
                      className="pt-2 border-t flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-75"
                      style={{ borderColor: activeTheme.borderColor }}
                    >
                      {!privacy.hideVenue && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" style={{ color: accentColor }} />
                          {evt.venue}
                        </span>
                      )}
                      <span>Attire: {evt.dressCode}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Right 7 Cols: Digital Guestbook & Blessings Wall */}
          {sectionVisibility.guestbook && !privacy.disableGuestbook && (
            <div className={sectionVisibility.events ? 'lg:col-span-7 space-y-6' : 'lg:col-span-12 space-y-6'}>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                    Digital Guestbook &amp; Aashirwad
                  </p>
                  <h2 className={`${headingFontClass} text-3xl font-bold mt-1`}>
                    Celebration Wishes &amp; Blessings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setGuestbookModalOpen(true)}
                  className="px-4 py-2.5 rounded-lg text-white text-xs font-semibold transition-opacity hover:opacity-95 cursor-pointer inline-flex items-center gap-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  <MessageSquareHeart className="w-4 h-4" style={{ color: accentColor }} />
                  <span>Leave a Wish</span>
                </button>
              </div>

              <div className="space-y-4">
                {approvedGuestbookEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-5 rounded-xl border space-y-2.5"
                    style={{
                      backgroundColor: activeTheme.surfaceBg,
                      borderColor: activeTheme.borderColor,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold">
                          {privacy.hideContributorNamesPublicly ? 'Loved One & Well-Wisher' : entry.guestName}
                        </h3>
                        <div className="text-xs opacity-60">{entry.relation}</div>
                      </div>
                      <span className="text-[11px] opacity-60">{entry.displayDate}</span>
                    </div>
                    <p className="font-serif-luxury italic text-base sm:text-lg leading-relaxed opacity-90">
                      “{entry.message}”
                    </p>
                  </div>
                ))}

                {demoData.recentBlessings.map((b) => (
                  <div
                    key={b.id}
                    className="p-5 rounded-xl border space-y-2.5"
                    style={{
                      backgroundColor: activeTheme.surfaceBg,
                      borderColor: activeTheme.borderColor,
                    }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold">
                          {b.isAnonymous || privacy.hideContributorNamesPublicly
                            ? 'Anonymous Well-Wisher'
                            : b.guestName}
                        </h3>
                        <div className="text-xs opacity-65">
                          {b.relation} · Blessed <strong>{b.goalTitle}</strong>
                        </div>
                      </div>
                      {!privacy.hideTargetAmounts && (
                        <div className="text-right tabular-nums">
                          <div className="text-xs font-bold" style={{ color: primaryColor }}>
                            ₹{formatInr(b.giftAmount)} Shagun
                          </div>
                          <div className="text-[10px] opacity-55">{b.timestamp}</div>
                        </div>
                      )}
                    </div>
                    <p className="font-serif-luxury italic text-base sm:text-lg leading-relaxed opacity-90">
                      “{b.message}”
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 6: PERSONALISED THANK-YOU SECTION & SUBTLE SHAGUNSHRI BRANDING */}
      {sectionVisibility.thankYou && (
        <section
          className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center space-y-5 border-t"
          style={{ borderColor: activeTheme.borderColor }}
        >
          <Heart className="w-6 h-6 mx-auto" style={{ color: primaryColor }} />
          <h2 className={`${headingFontClass} text-3xl sm:text-4xl font-bold`}>
            With Gratitude, {demoData.coupleNames}
          </h2>
          <p className="max-w-2xl mx-auto text-sm sm:text-base opacity-80 leading-relaxed font-serif-luxury italic text-xl">
            “{demoData.thankYouNote ||
              'From the bottom of our hearts, thank you for celebrating our new beginning and blessing the dreams that will shape our life together.'}”
          </p>
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4 text-xs opacity-65">
            <span>Personalised Celebration Link: {dynamicWeddingUrl}</span>
            {!hostMembership.removeBrandingEntitled ? (
              <>
                <span>·</span>
                <button
                  type="button"
                  onClick={onOpenCreateStudio}
                  className="underline hover:opacity-100 cursor-pointer font-semibold"
                  style={{ color: primaryColor }}
                >
                  Crafted with ShagunShri (Shagun se sapno tak...) — Create Your Free Celebration Page
                </button>
              </>
            ) : (
              <>
                <span>·</span>
                <span className="font-semibold">
                  White-Label Celebration Edition ({hostMembership.planName})
                </span>
              </>
            )}
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                setReportSubmittedMsg(null);
                setReportModalOpen(true);
              }}
              className="underline hover:opacity-100 cursor-pointer"
            >
              Report Inappropriate Content
            </button>
          </div>
        </section>
      )}

      {/* REPORT INAPPROPRIATE CONTENT MODAL (Step 3 Section 17) */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 text-[#262626] space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Trust &amp; Safety Moderation
                </span>
                <h3 className="font-serif-luxury text-2xl font-bold">
                  Report Wedding Page (/w/{demoData.slug})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="p-1.5 rounded-lg text-[#262626]/60 hover:text-[#262626] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSubmittedMsg ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium space-y-2 text-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
                <div>{reportSubmittedMsg}</div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitContentReport({
                    weddingId: demoData.id || 'wedding_aarav_ananya',
                    slug: demoData.slug,
                    coupleNames: demoData.coupleNames,
                    reporterEmail: reportEmail.trim() || 'anonymous.guest@shagunly.in',
                    reasonCategory: reportReasonCategory,
                    description:
                      reportDescription.trim() || 'Submitted via public wedding page report form.',
                  });
                  setReportDescription('');
                  setReportSubmittedMsg(
                    'Thank you. Your report has been logged for ShagunShri Super Admin moderation review.'
                  );
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Violation Category</label>
                  <select
                    value={reportReasonCategory}
                    onChange={(e) =>
                      setReportReasonCategory(
                        e.target.value as ContentReportItem['reasonCategory']
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  >
                    <option value="Inappropriate imagery">Inappropriate imagery</option>
                    <option value="Fake/impersonated couple">Fake/impersonated couple</option>
                    <option value="Spam or misleading links">Spam or misleading links</option>
                    <option value="Other violation">Other violation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Your Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={reportEmail}
                    onChange={(e) => setReportEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Details *</label>
                  <textarea
                    rows={3}
                    required
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="Describe the issue for our moderation team..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Report to Super Admin
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* FULLSCREEN GALLERY LIGHTBOX MODAL */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#262626] rounded-2xl overflow-hidden border border-[#B89A5E]/40"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 text-white border-b border-white/10">
              <div>
                <span className="text-xs text-[#B89A5E] font-semibold">{lightboxPhoto.eventTag}</span>
                <h4 className="font-serif-luxury text-xl font-bold">{lightboxPhoto.caption}</h4>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-lg text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-hidden bg-black flex items-center justify-center">
              <OptimizedPicture
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* DIGITAL GUESTBOOK LEAVE A WISH MODAL */}
      {guestbookModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 sm:p-7 text-[#262626] space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">Digital Guestbook</span>
                <h3 className="font-serif-luxury text-2xl font-bold">
                  Leave a Wedding Blessing for {demoData.coupleNames}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGuestbookModalOpen(false)}
                className="p-1.5 rounded-lg text-[#262626]/60 hover:text-[#262626] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {wishSubmittedNotice ? (
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
                <div>{wishSubmittedNotice}</div>
              </div>
            ) : (
              <form onSubmit={handleLeaveGuestbookWish} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={wishGuestName}
                    onChange={(e) => setWishGuestName(e.target.value)}
                    placeholder="e.g. Sunita & Rajesh Khanna"
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Relation to Couple</label>
                  <input
                    type="text"
                    value={wishRelation}
                    onChange={(e) => setWishRelation(e.target.value)}
                    placeholder="e.g. Family Friends"
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Your Wedding Blessing *</label>
                  <textarea
                    rows={3}
                    required
                    value={wishMessage}
                    onChange={(e) => setWishMessage(e.target.value)}
                    placeholder={`Write your heartfelt wishes for ${demoData.coupleNames}...`}
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                >
                  Post Wedding Blessing
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* DIRECT UPI GIFTING & WISHLIST CONTRIBUTION MODAL (Sections 13 & 14 — 0% Commission) */}
      {selectedGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 sm:p-8 shadow-2xl text-[#262626] my-8">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4D5C3]">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Direct UPI Gifting · 100% Shagun · 0% Commission</span>
                </span>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626] mt-0.5">
                  {selectedGoal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGoal(null)}
                className="p-1.5 rounded-lg text-[#262626]/60 hover:text-[#262626] hover:bg-[#E4D5C3]/40 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {contributionReceipt ? (
              <div className="py-6 space-y-5 text-center">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-mono font-bold text-[#782F40]">
                    Ref: {contributionReceipt.transactionRef} · UTR:{' '}
                    {contributionReceipt.upiTransactionRef}
                  </div>
                  <h4 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                    Direct UPI Contribution Reported!
                  </h4>
                  <p className="text-xs text-[#262626]/75 max-w-md mx-auto leading-relaxed">
                    Thank you, <strong>{contributionReceipt.contributorName}</strong>. Your Direct
                    UPI contribution has been recorded as a{' '}
                    <strong>Pending Reported Contribution</strong> in{' '}
                    <strong>{demoData.coupleNames}</strong>’s Digital Bahi-Khata. Once verified by
                    the host, it will automatically add to their Confirmed Wishlist Progress.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E4D5C3] text-left text-xs space-y-2 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#262626]/70">Bahi-Khata Reconciliation Status</span>
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px] uppercase">
                      Pending Host Verification
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#262626]/70">
                      Direct UPI Recipient ({demoUpiId})
                    </span>
                    <span className="font-semibold text-[#262626]">
                      ₹{formatInr(contributionReceipt.giftAmountInr)} (100%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#262626]/70">ShagunShri Commission / Service Fee</span>
                    <span className="font-semibold text-emerald-800">₹0 (0% Commission)</span>
                  </div>
                  <div className="pt-2 border-t border-[#E4D5C3] flex justify-between text-sm font-bold text-[#782F40]">
                    <span>Total Direct UPI Amount Reported</span>
                    <span>₹{formatInr(contributionReceipt.totalPayableInr)}</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                  Phase 1 Demonstration Notice: The UPI QR code is an event-specific demonstration
                  QR. No real banking transaction is processed.
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedGoal(null)}
                  className="w-full py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Return to {demoData.coupleNames}’s Celebration Page
                </button>
              </div>
            ) : isVerifyingModalSecurity ? (
              <div className="py-10 text-center space-y-3">
                <ShieldCheck className="w-8 h-8 text-[#782F40] mx-auto animate-pulse" />
                <div className="text-sm font-bold text-[#262626]">
                  Verifying Live Secure QR Lock Status...
                </div>
                <p className="text-xs text-[#262626]/70 max-w-sm mx-auto">
                  Fetching the latest server payment security state before displaying recipient UPI details.
                </p>
              </div>
            ) : isPaymentBlocked || modalSecurityError ? (
              <div className="py-6 space-y-4">
                <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-300 text-red-950 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-red-900">
                    <Lock className="w-5 h-5 text-red-700 shrink-0" />
                    <span>
                      Direct UPI Gifting Unavailable or Paused by ShagunShri Secure QR Lock
                    </span>
                  </div>
                  <p className="text-xs text-red-900 leading-relaxed">
                    {modalSecurityError ||
                      secureQrState?.freezeReason ||
                      'For guest and host payment security, Direct UPI QR display and monetary wishlist contributions are paused when gifting is frozen or security status cannot be verified.'}
                  </p>
                  <div className="text-[11px] text-red-800 pt-1 border-t border-red-200">
                    You can still leave a heartfelt blessing for {demoData.coupleNames} in their Digital Guestbook.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGoal(null)}
                  className="w-full py-2.5 rounded-xl bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                >
                  Close &amp; Return to Celebration Page
                </button>
              </div>
            ) : (
              <form onSubmit={handleSimulateSubmit} className="pt-5 space-y-4">
                {/* Event-Specific Demonstration Direct UPI QR Code (Authoritative Secure QR Lock) */}
                <div className="p-4 rounded-xl bg-white border border-[#E4D5C3] flex flex-col sm:flex-row items-center gap-4">
                  <img
                    src={demoUpiQrDataUrl}
                    alt={`Direct UPI QR for ${demoData.coupleNames}`}
                    className="w-28 h-28 rounded-xl border border-[#E4D5C3] p-1.5 bg-white shrink-0"
                  />
                  <div className="space-y-1 text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                        Step 1: Scan Event-Specific Direct UPI QR (Demo)
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-bold inline-flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" />
                        <span>Secure QR Lock v{secureQrState?.activeConfig?.version || 1}</span>
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#262626]">
                      {lockedRecipientName}
                    </div>
                    <div className="text-xs font-mono text-[#782F40] bg-[#FAF7F2] px-2.5 py-1 rounded border border-[#E4D5C3] inline-block">
                      UPI ID: {demoUpiId}
                    </div>
                    <p className="text-[11px] text-[#262626]/65 leading-snug">
                      100% of ₹{formatInr(giftAmount)} goes directly to the recipient with 0%
                      ShagunShri commission.
                    </p>
                  </div>
                </div>

                {/* Preset Gift Amounts: ₹501, ₹1,001, ₹2,101 and ₹5,001 + Custom */}
                <div>
                  <label className="block text-xs font-semibold text-[#262626] mb-2">
                    Step 2: Select or Enter Direct UPI Shagun Amount (INR)
                  </label>
                  <div className="grid grid-cols-4 gap-2 mb-2.5">
                    {PRESET_SHAGUN_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setGiftAmount(amt)}
                        className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                          giftAmount === amt
                            ? 'bg-[#782F40] text-white border-[#782F40]'
                            : 'bg-white text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                        }`}
                      >
                        ₹{formatInr(amt)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={101}
                    max={1000000}
                    value={giftAmount}
                    onChange={(e) => setGiftAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-sm font-semibold text-[#262626] tabular-nums focus:outline-2 focus:outline-[#782F40]"
                    placeholder="Enter custom gift amount (₹)"
                    required
                  />
                </div>

                {/* 0% Commission Direct UPI Summary Box */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between text-[#262626]">
                    <span>Direct UPI Amount to {demoData.coupleNames} (100%)</span>
                    <span className="font-bold">₹{formatInr(feeBreakdown.coupleAllocation)}</span>
                  </div>
                  <div className="flex items-center justify-between text-emerald-800 font-semibold">
                    <span>ShagunShri Gift Commission / Service Fee (0%)</span>
                    <span>₹0 (0% Commission)</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#262626] mb-1">
                      Guest Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g. Priya & Rahul Verma"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#262626] mb-1">
                      Relation to Host
                    </label>
                    <input
                      type="text"
                      value={guestRelation}
                      onChange={(e) => setGuestRelation(e.target.value)}
                      placeholder="e.g. Family Friends"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#262626] mb-1">
                      Optional UPI Ref / Last 4 Digits of UTR
                    </label>
                    <input
                      type="text"
                      value={upiRefInput}
                      onChange={(e) => setUpiRefInput(e.target.value)}
                      placeholder="e.g. 433219884120"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-mono text-[#262626]"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs text-[#262626] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isAnonymousGift}
                        onChange={(e) => setIsAnonymousGift(e.target.checked)}
                        className="rounded border-[#E4D5C3] text-[#782F40]"
                      />
                      <span>Hide my name on public page</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#262626] mb-1">
                    Blessing Note for Digital Bahi-Khata
                  </label>
                  <textarea
                    rows={2}
                    value={guestMessage}
                    onChange={(e) => setGuestMessage(e.target.value)}
                    placeholder={`Write a warm blessing for ${demoData.coupleNames}...`}
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                  />
                </div>

                <div className="p-3 rounded-lg bg-[#E4D5C3]/35 text-[11px] text-[#262626]/80 flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#782F40] shrink-0 mt-0.5" />
                  <span>
                    Digital Bahi-Khata Accuracy: Guest-reported UPI contributions are recorded as{' '}
                    <strong>Pending Reported Contributions</strong> and only increase confirmed
                    wishlist progress once verified by the host.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedGoal(null)}
                    className="px-4 py-2.5 rounded-lg border border-[#E4D5C3] text-xs font-semibold text-[#262626] hover:bg-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer tabular-nums"
                  >
                    Report Direct UPI Payment (₹{formatInr(giftAmount)})
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
