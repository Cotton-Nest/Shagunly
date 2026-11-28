import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Globe,
  Gift,
  Palette,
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
  Edit3,
  Eye,
  EyeOff,
  Lock,
  Sparkles,
  Download,
  Smartphone,
  Monitor,
  AlertTriangle,
  Search,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';
import {
  WEDDING_THEMES,
  WISHLIST_CATEGORIES,
  SHAGUNLY_IMAGES,
  WishlistGoal,
  VerificationStatusType,
  WebsiteVisibilityType,
  CoverLayoutStyle,
  FontPairingStyle,
  formatInr,
  resolveWeddingTheme,
} from '../data/shagunlyData';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import {
  getDynamicWeddingUrl,
  normalizeCoupleSlug,
} from '../utils/slugEngine';
import {
  buildQrSvgMarkup,
  downloadSvgFile,
} from '../utils/qrCodeGenerator';
import { OptimizedPicture } from './OptimizedPicture';
import { WeddingCardStudio } from './WeddingCardStudio';

export type DashboardSectionId =
  | 'overview'
  | 'website'
  | 'card-studio'
  | 'wishlist'
  | 'themes'
  | 'gallery'
  | 'contributions'
  | 'guestbook'
  | 'share'
  | 'verification'
  | 'settings';

interface CoupleDashboardProps {
  onOpenPublicWeddingPage: (slug: string) => void;
  onStartNewOnboarding: () => void;
  onOpenWebInvitationCard?: (cardSlug: string) => void;
}

const NAV_SECTIONS: Array<{
  id: DashboardSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'website', label: 'My Wedding Website', icon: Globe },
  { id: 'card-studio', label: 'Wedding Card Studio', icon: Sparkles },
  { id: 'wishlist', label: 'Dream Wishlist', icon: Gift },
  { id: 'themes', label: 'Wedding Themes', icon: Palette },
  { id: 'gallery', label: 'Photo Gallery', icon: ImageIcon },
  { id: 'contributions', label: 'Contributions', icon: IndianRupee },
  { id: 'guestbook', label: 'Guestbook', icon: MessageSquareHeart },
  { id: 'share', label: 'Share Website', icon: Share2 },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
  { id: 'settings', label: 'Account Settings', icon: Settings },
];

export const CoupleDashboard: React.FC<CoupleDashboardProps> = ({
  onOpenPublicWeddingPage,
  onStartNewOnboarding,
  onOpenWebInvitationCard,
}) => {
  const {
    weddings,
    activeWedding,
    activeDraft,
    setActiveWeddingById,
    checkSlugAvailability,
    saveDraftChanges,
    discardDraftChanges,
    publishWeddingChanges,
    setPublicationStatus,
    updateThemeConfig,
    updatePrivacySettings,
    updateVerificationStatus,
    addWishlistGoal,
    updateWishlistGoal,
    duplicateWishlistGoal,
    deleteWishlistGoal,
    reorderWishlistGoals,
    addGalleryPhoto,
    deleteGalleryPhoto,
    moderateGuestbookEntry,
    deleteGuestbookEntry,
    resetAllDemoTenants,
  } = useTenant();

  const { loginDemoCouple } = useAuth();

  const [activeSection, setActiveSection] = useState<DashboardSectionId>('overview');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Wedding Website Editor local state (synced with activeDraft)
  const [editorPartnerOne, setEditorPartnerOne] = useState(activeDraft.partnerOne);
  const [editorPartnerTwo, setEditorPartnerTwo] = useState(activeDraft.partnerTwo);
  const [editorDate, setEditorDate] = useState(activeDraft.weddingDate);
  const [editorCity, setEditorCity] = useState(activeDraft.city);
  const [editorVenue, setEditorVenue] = useState(activeDraft.venue);
  const [editorSlug, setEditorSlug] = useState(activeDraft.slug);
  const [editorWelcome, setEditorWelcome] = useState(activeDraft.welcomeNote);
  const [editorThankYou, setEditorThankYou] = useState(activeDraft.thankYouNote || '');
  const [editorStoryExcerpt, setEditorStoryExcerpt] = useState(activeDraft.storyExcerpt);
  const [editorFullStory, setEditorFullStory] = useState(activeDraft.fullStory || '');
  const [editorHeroImage, setEditorHeroImage] = useState(activeDraft.heroImage);
  const [editorCoupleImage, setEditorCoupleImage] = useState(activeDraft.coupleImage);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [slugChangeConfirmed, setSlugChangeConfirmed] = useState<boolean>(false);

  // Wishlist Manager state
  const [goalFormOpen, setGoalFormOpen] = useState<boolean>(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState<string>(WISHLIST_CATEGORIES[0]);
  const [goalTarget, setGoalTarget] = useState<number>(85000);
  const [goalDescription, setGoalDescription] = useState('');
  const [goalCoupleNote, setGoalCoupleNote] = useState('');
  const [goalImage, setGoalImage] = useState<string>(SHAGUNLY_IMAGES.goalHoneymoon);
  const [confirmDeleteGoalId, setConfirmDeleteGoalId] = useState<string | null>(null);

  // Theme preview state
  const [previewingThemeId, setPreviewingThemeId] = useState<string>(activeWedding.themeId);

  // Photo Gallery form state
  const [newPhotoUrl, setNewPhotoUrl] = useState<string>(SHAGUNLY_IMAGES.themePalace);
  const [newPhotoCaption, setNewPhotoCaption] = useState<string>('');
  const [newPhotoTag, setNewPhotoTag] = useState<string>('Wedding Celebration');

  // Contributions filter state
  const [contribSearch, setContribSearch] = useState<string>('');
  const [contribGoalFilter, setContribGoalFilter] = useState<string>('all');
  const [contribStatusFilter, setContribStatusFilter] = useState<string>('all');
  const [contribMinAmount, setContribMinAmount] = useState<number>(0);

  // Sync editor fields when active tenant changes
  useEffect(() => {
    setEditorPartnerOne(activeDraft.partnerOne);
    setEditorPartnerTwo(activeDraft.partnerTwo);
    setEditorDate(activeDraft.weddingDate);
    setEditorCity(activeDraft.city);
    setEditorVenue(activeDraft.venue);
    setEditorSlug(activeDraft.slug);
    setEditorWelcome(activeDraft.welcomeNote);
    setEditorThankYou(activeDraft.thankYouNote || '');
    setEditorStoryExcerpt(activeDraft.storyExcerpt);
    setEditorFullStory(activeDraft.fullStory || '');
    setEditorHeroImage(activeDraft.heroImage);
    setEditorCoupleImage(activeDraft.coupleImage);
    setPreviewingThemeId(activeWedding.themeId);
    setSlugChangeConfirmed(false);
  }, [activeWedding.id, activeDraft.id]);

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
  const previewTheme = resolveWeddingTheme(previewingThemeId);

  // Computed metrics for Overview
  const totalGoals = activeWedding.wishlist.length;
  const totalTargetInr = activeWedding.wishlist.reduce((sum, g) => sum + g.targetAmount, 0);
  const totalRaisedInr = activeWedding.wishlist.reduce((sum, g) => sum + g.raisedAmount, 0);
  const totalContributors = activeWedding.wishlist.reduce((sum, g) => sum + g.contributorsCount, 0);
  const completionPercent =
    totalTargetInr > 0 ? Math.min(100, Math.round((totalRaisedInr / totalTargetInr) * 100)) : 0;
  const totalWishes = (activeWedding.guestbook || []).length + activeWedding.recentBlessings.length;
  const visitsCount = activeWedding.visitsCount || 150;

  // Countdown calculation
  const weddingTargetDate = new Date(activeWedding.weddingDateIso || activeWedding.weddingDate || '2027-02-14');
  const daysRemaining = Math.max(
    1,
    Math.floor((weddingTargetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) || 78
  );

  // URL validation in Editor
  const editorSlugCheck = checkSlugAvailability(
    editorSlug,
    activeWedding.id,
    editorPartnerOne,
    editorPartnerTwo,
    editorDate
  );
  const isSlugModifiedFromPublished =
    normalizeCoupleSlug(editorSlug) !== normalizeCoupleSlug(activeWedding.slug);

  const handleCopyUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fullWeddingUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  const handleSaveEditorDraft = () => {
    if (!activeWedding.id) return;
    const s1 = editorPartnerOne.trim().split(/\s+/)[0] || 'Partner';
    const s2 = editorPartnerTwo.trim().split(/\s+/)[0] || 'Partner';
    saveDraftChanges(activeWedding.id, {
      partnerOne: editorPartnerOne,
      partnerTwo: editorPartnerTwo,
      coupleNames: `${s1} & ${s2}`,
      weddingDate: editorDate,
      city: editorCity,
      venue: editorVenue,
      slug: editorSlugCheck.normalizedSlug || activeWedding.slug,
      welcomeNote: editorWelcome,
      thankYouNote: editorThankYou,
      storyExcerpt: editorStoryExcerpt,
      fullStory: editorFullStory,
      heroImage: editorHeroImage,
      coupleImage: editorCoupleImage,
    });
    showToast('Unpublished draft saved! Your live /w/' + activeWedding.slug + ' page remains unchanged until you publish.');
  };

  const handlePublishEditorChanges = () => {
    if (!activeWedding.id) return;
    if (
      isSlugModifiedFromPublished &&
      activeWedding.publicationStatus === 'published' &&
      !slugChangeConfirmed
    ) {
      showToast('Please confirm the URL change warning checkbox before changing an already-published wedding URL.');
      return;
    }

    const s1 = editorPartnerOne.trim().split(/\s+/)[0] || 'Partner';
    const s2 = editorPartnerTwo.trim().split(/\s+/)[0] || 'Partner';
    const result = publishWeddingChanges(activeWedding.id, {
      partnerOne: editorPartnerOne,
      partnerTwo: editorPartnerTwo,
      coupleNames: `${s1} & ${s2}`,
      weddingDate: editorDate,
      city: editorCity,
      venue: editorVenue,
      slug: editorSlug,
      welcomeNote: editorWelcome,
      thankYouNote: editorThankYou,
      storyExcerpt: editorStoryExcerpt,
      fullStory: editorFullStory,
      heroImage: editorHeroImage,
      coupleImage: editorCoupleImage,
    });

    if (!result.success) {
      showToast(result.error || 'Unable to publish changes.');
      return;
    }

    setSlugChangeConfirmed(false);
    showToast(`Published changes live to /w/${result.wedding?.slug}!`);
  };

  const handleSaveWishlistGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWedding.id || !goalTitle.trim()) return;

    if (editingGoalId) {
      updateWishlistGoal(activeWedding.id, editingGoalId, {
        title: goalTitle.trim(),
        category: goalCategory,
        targetAmount: Math.max(500, Number(goalTarget) || 25000),
        description: goalDescription.trim(),
        coupleNote: goalCoupleNote.trim(),
        image: goalImage,
      });
      showToast('Wishlist goal updated.');
    } else {
      addWishlistGoal(activeWedding.id, {
        title: goalTitle.trim(),
        category: goalCategory,
        targetAmount: Math.max(500, Number(goalTarget) || 25000),
        description:
          goalDescription.trim() ||
          'A meaningful milestone added to our personalised ShagunShri wedding wishlist.',
        coupleNote: goalCoupleNote.trim() || 'Thank you for blessing this dream with us!',
        image: goalImage,
        suggestedAmounts: [501, 1001, 2101, 5001],
        isActive: true,
      });
      showToast('New dream wishlist goal added.');
    }

    setGoalTitle('');
    setGoalDescription('');
    setGoalCoupleNote('');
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
    setGoalFormOpen(true);
  };

  // Filtered contributions list
  const contributionsList = activeWedding.contributions || [];
  const filteredContributions = contributionsList.filter((c) => {
    if (contribGoalFilter !== 'all' && c.goalId !== contribGoalFilter) return false;
    if (contribStatusFilter !== 'all' && c.paymentStatus !== contribStatusFilter) return false;
    if (contribMinAmount > 0 && c.giftAmountInr < contribMinAmount) return false;
    if (contribSearch.trim()) {
      const q = contribSearch.toLowerCase();
      const matchName = c.contributorName.toLowerCase().includes(q);
      const matchRef = c.transactionRef.toLowerCase().includes(q);
      const matchGoal = c.goalTitle.toLowerCase().includes(q);
      if (!matchName && !matchRef && !matchGoal) return false;
    }
    return true;
  });

  const handleExportContributionsCsv = () => {
    const headers = [
      'Transaction Reference',
      'Date',
      'Contributor Name',
      'Anonymous',
      'Wishlist Goal',
      'Gift Amount (INR)',
      'ShagunShri Fee 3% (INR)',
      'Total Paid (INR)',
      'Payment Status',
      'Settlement Status',
      'Blessing',
    ];
    const rows = filteredContributions.map((c) => [
      c.transactionRef,
      c.displayDate,
      `"${c.contributorName.replace(/"/g, '""')}"`,
      c.isAnonymous ? 'Yes' : 'No',
      `"${c.goalTitle.replace(/"/g, '""')}"`,
      c.giftAmountInr,
      c.serviceFeeInr,
      c.totalPayableInr,
      c.paymentStatus,
      c.settlementStatus,
      `"${c.blessingMessage.replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shagunshri-contributions-${activeWedding.slug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported ShagunShri contributions report (.csv)');
  };

  const handleDownloadInvitationCard = () => {
    const qrSvg = buildQrSvgMarkup(fullWeddingUrl, activeTheme.primaryColor, '#FFFFFF', activeTheme.accentColor);
    const invitationSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 820" width="600" height="820">
      <rect width="600" height="820" rx="24" fill="${activeTheme.canvasBg}" stroke="${activeTheme.accentColor}" stroke-width="4" />
      <rect x="20" y="20" width="560" height="780" rx="18" fill="none" stroke="${activeTheme.primaryColor}" stroke-width="1.5" />
      <text x="300" y="85" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="14" fill="${activeTheme.primaryColor}" letter-spacing="3">SHAGUNSHRI · SHUBH VIVAH INVITATION</text>
      <text x="300" y="150" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="42" font-weight="600" fill="#262626">${activeWedding.coupleNames}</text>
      <text x="300" y="190" text-anchor="middle" font-family="sans-serif" font-size="15" fill="${activeTheme.primaryColor}">${activeWedding.weddingDate} · ${activeWedding.city}</text>
      <text x="300" y="220" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#555555">${activeWedding.venue}</text>
      <g transform="translate(180, 260)">
        ${qrSvg}
      </g>
      <text x="300" y="560" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="22" font-weight="500" font-style="italic" fill="${activeTheme.primaryColor}">“Shagun se sapno tak...”</text>
      <text x="300" y="595" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#333333">Scan the QR code or visit our personalised wedding website &amp; dream wishlist:</text>
      <rect x="90" y="618" width="420" height="44" rx="10" fill="#FFFFFF" stroke="${activeTheme.borderColor}" />
      <text x="300" y="645" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="${activeTheme.primaryColor}">${fullWeddingUrl}</text>
      <text x="300" y="740" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="18" font-weight="600" fill="${activeTheme.primaryColor}">ShagunShri · ${activeTheme.name} Theme</text>
      <text x="300" y="764" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="14.5" font-weight="600" font-style="italic" fill="#9C6A2C">Shagun se sapno tak...</text>
    </svg>`;
    downloadSvgFile(invitationSvg, `shagunshri-invitation-${activeWedding.slug}.svg`);
    showToast('Downloaded personalised ShagunShri digital wedding invitation card (.svg)!');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#262626]">
      {/* Multi-Tenant Workspace Switcher Strip */}
      <div className="bg-[#262626] text-[#FAF7F2] border-b border-[#B89A5E]/40 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-2.5 py-1 rounded bg-[#782F40] text-[#FAF7F2] font-semibold border border-[#B89A5E]/40">
              Couple SaaS Dashboard · Demo Mode
            </span>
            <span className="text-[#E4D5C3]">Active Couple Tenant:</span>
            <select
              value={activeWedding.id}
              onChange={(e) => handleSwitchTenant(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white/10 border border-[#B89A5E]/50 text-white text-xs font-semibold cursor-pointer"
            >
              {weddings.map((w) => (
                <option key={w.id} value={w.id} className="text-[#262626]">
                  {w.coupleNames} — /w/{w.slug} ({resolveWeddingTheme(w.themeId).name})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartNewOnboarding}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#FAF7F2] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span>Onboard Another Couple</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPublicWeddingPage(activeWedding.slug)}
              className="px-3.5 py-1.5 rounded-lg bg-[#B89A5E] hover:bg-[#E4D5C3] text-[#262626] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>View Live /w/{activeWedding.slug}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {toastMessage && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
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

      {/* Main SaaS Dashboard Shell: Sidebar + Active Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 3 Columns: 10-Item SaaS Navigation Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span
                className={`px-2.5 py-0.5 rounded text-[11px] font-semibold uppercase ${
                  activeWedding.publicationStatus === 'published'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {activeWedding.publicationStatus || 'published'}
              </span>
              <span className="text-[11px] text-[#262626]/60 capitalize">
                {activeWedding.privacy?.visibility || 'public'}
              </span>
            </div>
            <div>
              <h2 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                {activeWedding.coupleNames}
              </h2>
              <p className="text-xs text-[#262626]/65">{activeWedding.weddingDate}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2">
              <code className="text-xs font-mono font-semibold text-[#782F40] truncate">
                /w/{activeWedding.slug}
              </code>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="text-xs font-semibold text-[#262626]/70 hover:text-[#782F40] cursor-pointer shrink-0"
                title="Copy personalised link"
              >
                {copiedLink ? 'Copied!' : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <nav
            aria-label="Couple Dashboard Navigation"
            className="bg-white rounded-2xl border border-[#E4D5C3] p-2.5 space-y-1"
          >
            {NAV_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs sm:text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#782F40] text-white font-semibold'
                      : 'text-[#262626]/80 hover:bg-[#FAF7F2] hover:text-[#782F40]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#E4D5C3]' : 'text-[#782F40]'}`} />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right 9 Columns: Active Dashboard Section Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {/* 1. OVERVIEW */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* Demonstration Notice Banner */}
              <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#782F40] shrink-0" />
                  <span>
                    <strong>Demonstration Statistics Notice:</strong> All financial figures, contributor counts, and settlements shown below are isolated simulated metrics—no real money has been collected or transferred.
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold">Tenant ID: {activeWedding.id}</span>
              </div>

              {/* Primary KPI Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                  <div className="text-xs text-[#262626]/65">Wedding Countdown</div>
                  <div className="font-serif-luxury text-3xl font-bold text-[#782F40] tabular-nums">
                    {daysRemaining} Days to Go
                  </div>
                  <div className="text-xs text-[#262626]/60">{activeWedding.weddingDate}</div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                  <div className="text-xs text-[#262626]/65">Total Simulated Gifts Received</div>
                  <div className="font-serif-luxury text-3xl font-bold text-[#262626] tabular-nums">
                    ₹{formatInr(totalRaisedInr)}
                  </div>
                  <div className="text-xs text-[#782F40] font-semibold tabular-nums">
                    {completionPercent}% of ₹{formatInr(totalTargetInr)} Wishlist Goal
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                  <div className="text-xs text-[#262626]/65">Website Publication Status</div>
                  <div className="font-serif-luxury text-3xl font-bold text-emerald-800 capitalize">
                    {activeWedding.publicationStatus || 'Published'}
                  </div>
                  <div className="text-xs font-mono text-[#782F40] truncate">/w/{activeWedding.slug}</div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                  <div className="text-xs text-[#262626]/65">Total Wishlist Goals</div>
                  <div className="font-serif-luxury text-3xl font-bold text-[#262626] tabular-nums">
                    {totalGoals} Milestones
                  </div>
                  <div className="text-xs text-[#262626]/60">
                    {activeWedding.wishlist.filter((g) => g.isActive !== false).length} active on public page
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                  <div className="text-xs text-[#262626]/65">Simulated Contributors &amp; Wishes</div>
                  <div className="font-serif-luxury text-3xl font-bold text-[#262626] tabular-nums">
                    {totalContributors} Contributors
                  </div>
                  <div className="text-xs text-[#262626]/60 tabular-nums">
                    {totalWishes} Guest Wishes in Archive
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-1">
                  <div className="text-xs text-[#262626]/65">Simulated Website Visits</div>
                  <div className="font-serif-luxury text-3xl font-bold text-[#262626] tabular-nums">
                    {visitsCount.toLocaleString('en-IN')} Visits
                  </div>
                  <div className="text-xs text-[#262626]/60">Theme: {activeTheme.name}</div>
                </div>
              </div>

              {/* Personalised Website URL Banner */}
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#782F40]">
                    Your Personalised Wedding Website Link
                  </div>
                  <div className="font-mono text-sm sm:text-base font-bold text-[#262626] break-all">
                    {fullWeddingUrl}
                  </div>
                  <p className="text-xs text-[#262626]/65">
                    Dynamically resolved using the application’s configured origin.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#782F40]" />
                    <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPublicWeddingPage(activeWedding.slug)}
                    className="px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span>Preview Website</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#E4D5C3]" />
                  </button>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Quick Actions
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveSection('card-studio')}
                    className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#E4D5C3]" />
                    <span>Open Digital Wedding Card Studio →</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveSection('website')}
                    className="p-3.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-left space-y-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 text-[#782F40]" />
                    <div className="text-xs font-semibold">Edit Website</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('wishlist');
                      setGoalFormOpen(true);
                    }}
                    className="p-3.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-left space-y-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#782F40]" />
                    <div className="text-xs font-semibold">Add Wishlist Goal</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPublicWeddingPage(activeWedding.slug)}
                    className="p-3.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-left space-y-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-[#782F40]" />
                    <div className="text-xs font-semibold">Preview Website</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('share')}
                    className="p-3.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-left space-y-1.5 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-[#782F40]" />
                    <div className="text-xs font-semibold">Share Website</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('themes')}
                    className="p-3.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-left space-y-1.5 cursor-pointer"
                  >
                    <Palette className="w-4 h-4 text-[#782F40]" />
                    <div className="text-xs font-semibold">Change Theme</div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. MY WEDDING WEBSITE (EDITOR WITH DRAFT VS PUBLISHED & DESKTOP/MOBILE PREVIEW) */}
          {activeSection === 'website' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4D5C3] pb-4">
                  <div>
                    <span className="text-xs font-semibold text-[#782F40]">
                      Wedding Website Editor · Draft &amp; Publish Workflow
                    </span>
                    <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                      Customise {activeWedding.coupleNames}’s Website
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveEditorDraft}
                      className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPublicWeddingPage(activeWedding.slug)}
                      className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                    >
                      Preview Live
                    </button>
                    <button
                      type="button"
                      onClick={handlePublishEditorChanges}
                      className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                    >
                      {activeWedding.publicationStatus === 'published'
                        ? 'Update Published Website'
                        : 'Publish Website'}
                    </button>
                    {activeWedding.publicationStatus === 'published' && activeWedding.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setPublicationStatus(activeWedding.id!, 'unpublished');
                          showToast('Website unpublished. Guests visiting /w/' + activeWedding.slug + ' will see an unpublished notice.');
                        }}
                        className="px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-xs font-semibold cursor-pointer"
                      >
                        Unpublish Website
                      </button>
                    )}
                  </div>
                </div>

                {activeWedding.hasUnpublishedDraft && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>Unpublished Draft Active:</strong> You have saved draft edits ({activeWedding.lastSavedDraftAt}) that are not yet live on <code>/w/{activeWedding.slug}</code>.
                    </span>
                    {activeWedding.id && (
                      <button
                        type="button"
                        onClick={() => {
                          discardDraftChanges(activeWedding.id!);
                          showToast('Discarded unpublished draft changes.');
                        }}
                        className="underline font-semibold cursor-pointer"
                      >
                        Discard Draft
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Partner One Full Name</label>
                    <input
                      type="text"
                      value={editorPartnerOne}
                      onChange={(e) => setEditorPartnerOne(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Partner Two Full Name</label>
                    <input
                      type="text"
                      value={editorPartnerTwo}
                      onChange={(e) => setEditorPartnerTwo(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Wedding Date</label>
                    <input
                      type="text"
                      value={editorDate}
                      onChange={(e) => setEditorDate(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Wedding City</label>
                    <input
                      type="text"
                      value={editorCity}
                      onChange={(e) => setEditorCity(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Optional Wedding Venue</label>
                    <input
                      type="text"
                      value={editorVenue}
                      onChange={(e) => setEditorVenue(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                {/* Personalised URL Slug Manager with Shared Link Warning */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-[#262626]">
                      Personalised Website URL Slug (Preserved When Wedding Details Are Edited)
                    </label>
                    <span
                      className={`text-xs font-semibold ${
                        editorSlugCheck.isAvailable ? 'text-emerald-800' : 'text-red-700'
                      }`}
                    >
                      {editorSlugCheck.statusMessage}
                    </span>
                  </div>
                  <div className="flex items-center rounded-lg border border-[#E4D5C3] bg-white overflow-hidden">
                    <span className="px-3 py-2 bg-[#E4D5C3]/30 text-xs font-mono text-[#262626]/70 border-r border-[#E4D5C3]">
                      /w/
                    </span>
                    <input
                      type="text"
                      value={editorSlug}
                      onChange={(e) => setEditorSlug(normalizeCoupleSlug(e.target.value))}
                      className="flex-1 px-3 py-2 text-xs font-mono font-bold text-[#782F40] focus:outline-none"
                    />
                  </div>

                  {editorSlugCheck.suggestions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[#262626]/70">Available alternatives:</span>
                      {editorSlugCheck.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setEditorSlug(s)}
                          className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3] font-mono text-[#782F40] font-semibold cursor-pointer"
                        >
                          /w/{s}
                        </button>
                      ))}
                    </div>
                  )}

                  {isSlugModifiedFromPublished && activeWedding.publicationStatus === 'published' && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-2">
                      <div className="flex items-center gap-2 font-semibold">
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>
                          Warning: You are changing an already published URL (/w/{activeWedding.slug} → /w/{editorSlugCheck.normalizedSlug}).
                        </span>
                      </div>
                      <p className="text-[11px]">
                        Any printed QR codes or WhatsApp links already shared with your old link will stop pointing to this address.
                      </p>
                      <label className="flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={slugChangeConfirmed}
                          onChange={(e) => setSlugChangeConfirmed(e.target.checked)}
                        />
                        <span>I understand and want to update our shared wedding URL</span>
                      </label>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Cover Photograph URL</label>
                    <input
                      type="text"
                      value={editorHeroImage}
                      onChange={(e) => setEditorHeroImage(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Couple Portrait Photograph URL</label>
                    <input
                      type="text"
                      value={editorCoupleImage}
                      onChange={(e) => setEditorCoupleImage(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Story Headline Excerpt</label>
                  <textarea
                    rows={2}
                    value={editorStoryExcerpt}
                    onChange={(e) => setEditorStoryExcerpt(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Full Wedding Story</label>
                  <textarea
                    rows={3}
                    value={editorFullStory}
                    onChange={(e) => setEditorFullStory(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Welcome Message</label>
                    <textarea
                      rows={3}
                      value={editorWelcome}
                      onChange={(e) => setEditorWelcome(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Thank-You Message</label>
                    <textarea
                      rows={3}
                      value={editorThankYou}
                      onChange={(e) => setEditorThankYou(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Desktop and Mobile Live Preview Frame */}
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[#782F40]">Live Responsive Preview</span>
                    <h3 className="font-serif-luxury text-2xl font-bold">
                      Desktop &amp; Mobile Draft Preview
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#FAF7F2] p-1 rounded-xl border border-[#E4D5C3]">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('desktop')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        previewViewport === 'desktop'
                          ? 'bg-[#782F40] text-white'
                          : 'text-[#262626]/70'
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
                          : 'text-[#262626]/70'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Mobile</span>
                    </button>
                  </div>
                </div>

                <div
                  className={`mx-auto rounded-2xl border-2 overflow-hidden transition-all ${
                    previewViewport === 'mobile' ? 'max-w-sm' : 'w-full'
                  }`}
                  style={{
                    backgroundColor: activeTheme.canvasBg,
                    borderColor: activeTheme.borderColor,
                  }}
                >
                  <div className="px-4 py-2 bg-[#262626] text-white text-[11px] flex items-center justify-between">
                    <span className="font-mono text-[#E4D5C3]">/w/{editorSlugCheck.normalizedSlug}</span>
                    <span>{activeTheme.name} ({previewViewport})</span>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="text-xs font-semibold" style={{ color: activeTheme.primaryColor }}>
                      {editorDate} · {editorCity}
                    </div>
                    <h4 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                      {editorPartnerOne.split(/\s+/)[0]} &amp; {editorPartnerTwo.split(/\s+/)[0]}
                    </h4>
                    <p className="text-xs italic" style={{ color: activeTheme.primaryColor }}>
                      “{editorStoryExcerpt}”
                    </p>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">{editorWelcome}</p>
                  </div>
                </div>
              </div>
            </div>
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

                  <button
                    type="button"
                    onClick={() => {
                      setEditingGoalId(null);
                      setGoalTitle('');
                      setGoalDescription('');
                      setGoalCoupleNote('');
                      setGoalFormOpen((prev) => !prev);
                    }}
                    className="px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[#E4D5C3]" />
                    <span>{goalFormOpen ? 'Close Goal Form' : 'Add New Wishlist Goal'}</span>
                  </button>
                </div>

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

                    <div>
                      <label className="block text-xs font-semibold mb-1">Personal Couple Note</label>
                      <input
                        type="text"
                        value={goalCoupleNote}
                        onChange={(e) => setGoalCoupleNote(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>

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
                            <div>
                              <span className="font-bold text-[#782F40]">
                                Simulated Received: ₹{formatInr(goal.raisedAmount)}
                              </span>{' '}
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

          {/* 4. WEDDING THEMES (5 DISTINCT THEMES + CUSTOMISATION) */}
          {activeSection === 'themes' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
                <div>
                  <span className="text-xs font-semibold text-[#782F40]">
                    5 Genuinely Distinct Wedding Themes
                  </span>
                  <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                    Preview &amp; Customise Your Wedding Website Theme
                  </h2>
                  <p className="text-xs text-[#262626]/70 mt-1">
                    Click any theme below to preview its distinct architecture, ornamental motifs, and colour palette before applying it to <code>/w/{activeWedding.slug}</code>.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {WEDDING_THEMES.map((theme) => {
                    const isApplied = activeTheme.id === theme.id;
                    const isPreviewing = previewTheme.id === theme.id;

                    return (
                      <div
                        key={theme.id}
                        className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                          isPreviewing
                            ? 'border-[#782F40] bg-[#782F40]/5 ring-2 ring-[#782F40]/20'
                            : 'border-[#E4D5C3] bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span style={{ color: theme.primaryColor }}>{theme.tier}</span>
                            {isApplied && (
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                Applied ✓
                              </span>
                            )}
                          </div>
                          <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                            {theme.name}
                          </h3>
                          <p className="text-xs font-semibold text-[#262626]/80">{theme.tagline}</p>
                          <p className="text-xs text-[#262626]/70 leading-relaxed">{theme.description}</p>
                        </div>

                        <div className="pt-4 mt-4 border-t border-[#E4D5C3] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewingThemeId(theme.id)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!activeWedding.id) return;
                              updateThemeConfig(
                                activeWedding.id,
                                {
                                  themeId: theme.id,
                                  primaryColor: theme.primaryColor,
                                  accentColor: theme.accentColor,
                                  canvasBg: theme.canvasBg,
                                  coverLayout: theme.defaultCoverLayout,
                                  fontPairing: theme.defaultFontPairing,
                                },
                                theme.id
                              );
                              setPreviewingThemeId(theme.id);
                              showToast(`Applied "${theme.name}" theme to /w/${activeWedding.slug}!`);
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                          >
                            {isApplied ? 'Active Theme' : 'Apply Theme'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Live Theme Preview Box */}
                <div
                  className="rounded-2xl border-2 p-6 space-y-3"
                  style={{
                    backgroundColor: previewTheme.canvasBg,
                    borderColor: previewTheme.accentColor,
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold" style={{ color: previewTheme.primaryColor }}>
                      Previewing: {previewTheme.name} ({previewTheme.defaultCoverLayout})
                    </span>
                    <span className="opacity-70">{previewTheme.typographyNote}</span>
                  </div>
                  <h4 className="font-serif-luxury text-3xl font-bold" style={{ color: previewTheme.textColor }}>
                    {activeWedding.coupleNames} — {activeWedding.weddingDate}
                  </h4>
                  <p className="text-xs opacity-80">{activeWedding.welcomeNote}</p>
                </div>

                {/* Granular Theme Customisation Controls */}
                <div className="pt-4 border-t border-[#E4D5C3] space-y-4">
                  <h3 className="font-serif-luxury text-2xl font-bold">
                    Customise Colours, Fonts, Cover Layout &amp; Section Visibility
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Cover Layout Style</label>
                      <select
                        value={activeWedding.themeConfig?.coverLayout || activeTheme.defaultCoverLayout}
                        onChange={(e) =>
                          activeWedding.id &&
                          updateThemeConfig(activeWedding.id, {
                            coverLayout: e.target.value as CoverLayoutStyle,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                      >
                        <option value="arch-frame">Royal Arch Frame</option>
                        <option value="editorial-split">Modern Editorial Split</option>
                        <option value="cinematic-monogram">Centered Monogram Crest</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Typography Pairing</label>
                      <select
                        value={activeWedding.themeConfig?.fontPairing || activeTheme.defaultFontPairing}
                        onChange={(e) =>
                          activeWedding.id &&
                          updateThemeConfig(activeWedding.id, {
                            fontPairing: e.target.value as FontPairingStyle,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                      >
                        <option value="cormorant-jakarta">Cormorant Garamond + Plus Jakarta Sans</option>
                        <option value="editorial-clean">Editorial High-Contrast Serif</option>
                        <option value="classic-serif">Romantic Italic Serif</option>
                        <option value="botanical-modern">Botanical Modern Display</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Primary Accent Colour</label>
                      <div className="flex items-center gap-2">
                        {['#782F40', '#262626', '#8E3B4E', '#365341', '#6B4F2A'].map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              activeWedding.id &&
                              updateThemeConfig(activeWedding.id, { primaryColor: hex })
                            }
                            className="w-7 h-7 rounded-full border-2 border-white shadow cursor-pointer"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Section Visibility Toggles */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    {[
                      { key: 'story', label: 'Our Story Section' },
                      { key: 'milestones', label: 'Relationship Milestones' },
                      { key: 'wishlist', label: 'Dream Wishlist' },
                      { key: 'events', label: 'Ceremony Schedule' },
                      { key: 'gallery', label: 'Photo Gallery' },
                      { key: 'guestbook', label: 'Digital Guestbook' },
                      { key: 'thankYou', label: 'Thank-You Section' },
                    ].map((sec) => {
                      const currentVis = activeWedding.themeConfig?.sectionVisibility || {
                        story: true,
                        milestones: true,
                        wishlist: true,
                        events: true,
                        gallery: true,
                        guestbook: true,
                        thankYou: true,
                      };
                      const isChecked =
                        currentVis[sec.key as keyof typeof currentVis] ?? true;

                      return (
                        <label
                          key={sec.key}
                          className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs font-medium cursor-pointer"
                        >
                          <span>{sec.label}</span>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) =>
                              activeWedding.id &&
                              updateThemeConfig(activeWedding.id, {
                                sectionVisibility: {
                                  ...currentVis,
                                  [sec.key]: e.target.checked,
                                },
                              })
                            }
                          />
                        </label>
                      );
                    })}

                    <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs font-medium cursor-pointer">
                      <span>Smooth Animations</span>
                      <input
                        type="checkbox"
                        checked={activeWedding.themeConfig?.animationsEnabled ?? true}
                        onChange={(e) =>
                          activeWedding.id &&
                          updateThemeConfig(activeWedding.id, {
                            animationsEnabled: e.target.checked,
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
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

          {/* 6. CONTRIBUTIONS (CONTRIBUTION HISTORY LEDGER) */}
          {activeSection === 'contributions' && (
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-[#782F40]">
                    Simulated Contribution History · Integer-Paise 3% Fee Ledger
                  </span>
                  <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                    Gift Contributions &amp; Settlement Ledger
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleExportContributionsCsv}
                  className="px-4 py-2 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#B89A5E]" />
                  <span>Export Demo Report (.CSV)</span>
                </button>
              </div>

              {/* Filter Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Search Name or Ref</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#262626]/50 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={contribSearch}
                      onChange={(e) => setContribSearch(e.target.value)}
                      placeholder="SHG-DEMO..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">Filter by Wishlist Goal</label>
                  <select
                    value={contribGoalFilter}
                    onChange={(e) => setContribGoalFilter(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  >
                    <option value="all">All Wishlist Goals</option>
                    {activeWedding.wishlist.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">Minimum Gift Amount</label>
                  <select
                    value={contribMinAmount}
                    onChange={(e) => setContribMinAmount(Number(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  >
                    <option value={0}>Any Amount</option>
                    <option value={1000}>₹1,000+</option>
                    <option value={5000}>₹5,000+</option>
                    <option value={10000}>₹10,000+</option>
                    <option value={20000}>₹20,000+</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">Transaction Status</label>
                  <select
                    value={contribStatusFilter}
                    onChange={(e) => setContribStatusFilter(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  >
                    <option value="all">All Statuses</option>
                    <option value="succeeded">Succeeded (Demo)</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>

              {/* Contributions Table / Cards */}
              <div className="space-y-3">
                {filteredContributions.length === 0 ? (
                  <div className="p-8 text-center rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/65">
                    No simulated contributions match your filter criteria. Visit <code>/w/{activeWedding.slug}</code> and click “Send Shagun” to simulate a new contribution!
                  </div>
                ) : (
                  filteredContributions.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 sm:p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#782F40]">
                              {c.transactionRef}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold uppercase">
                              {c.paymentStatus}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#E4D5C3]/50 text-[#262626] text-[10px] font-semibold">
                              Settlement: {c.settlementStatus}
                            </span>
                            {c.isAnonymous && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                                Anonymous Publicly
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-[#262626] mt-1">
                            {c.contributorName}{' '}
                            <span className="font-normal text-xs text-[#262626]/65">
                              ({c.relation}) · Goal: <strong>{c.goalTitle}</strong>
                            </span>
                          </h3>
                        </div>

                        <div className="text-right tabular-nums">
                          <div className="text-sm font-bold text-[#782F40]">
                            Couple Gift: ₹{formatInr(c.giftAmountInr)}
                          </div>
                          <div className="text-[11px] text-[#262626]/65">
                            + ₹{formatInr(c.serviceFeeInr)} (3% fee) ={' '}
                            <strong>₹{formatInr(c.totalPayableInr)} Total</strong> · {c.displayDate}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs italic text-[#262626]/80 border-t border-[#E4D5C3]/60 pt-2">
                        Blessing: “{c.blessingMessage}”
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 7. DIGITAL GUESTBOOK */}
          {activeSection === 'guestbook' && (
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-[#782F40]">Digital Guestbook Moderation</span>
                  <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                    Manage Guest Wishes &amp; Blessings
                  </h2>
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
                    <span>Enable Moderation Before Publishing</span>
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

              <div className="space-y-3">
                {(activeWedding.guestbook || []).length === 0 ? (
                  <div className="p-8 text-center rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/65">
                    No guestbook messages yet. Guests can click “Leave a Wish” on your public wedding page.
                  </div>
                ) : (
                  (activeWedding.guestbook || []).map((entry) => (
                    <div
                      key={entry.id}
                      className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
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
                        </div>
                        <p className="text-xs italic text-[#262626]/85">“{entry.message}”</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {entry.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              activeWedding.id &&
                              moderateGuestbookEntry(activeWedding.id, entry.id, 'approved')
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {entry.status !== 'hidden' && (
                          <button
                            type="button"
                            onClick={() =>
                              activeWedding.id &&
                              moderateGuestbookEntry(activeWedding.id, entry.id, 'hidden')
                            }
                            className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                          >
                            Hide
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            activeWedding.id && deleteGuestbookEntry(activeWedding.id, entry.id)
                          }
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

          {/* 9. BENEFICIARY VERIFICATION INTERFACE */}
          {activeSection === 'verification' && (
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Beneficiary Verification · Prepared Provider-Managed Workflow
                </span>
                <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                  Payout &amp; Beneficiary Verification Status
                </h2>
                <p className="text-xs text-[#262626]/75 mt-1 leading-relaxed">
                  Prepared for future provider-managed onboarding (e.g. Cashfree Easy Split or approved payment partner). ShagunShri never collects or stores Aadhaar, PAN, identity documents, bank account numbers, or OTPs directly.
                </p>
              </div>

              {/* Current Status Card */}
              <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#262626]/65">
                    Current Demonstration Status for {activeWedding.coupleNames}
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-[#782F40] text-white text-xs font-semibold uppercase">
                    {(activeWedding.verification?.status || 'not_started').replace('_', ' ')}
                  </span>
                </div>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  {activeWedding.verification?.providerName || 'Cashfree Easy Split (Prepared Workflow)'}
                </h3>
                <p className="text-xs text-[#262626]/80 leading-relaxed">
                  {activeWedding.verification?.statusMessage}
                </p>
              </div>

              {/* Demonstration Status Simulator Switcher */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#262626]">
                  Preview All 5 Beneficiary Verification States (Demonstration Switcher):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  {[
                    { id: 'not_started' as VerificationStatusType, label: 'Verification Not Started' },
                    { id: 'pending' as VerificationStatusType, label: 'Verification Pending' },
                    { id: 'under_review' as VerificationStatusType, label: 'Under Review' },
                    { id: 'verified' as VerificationStatusType, label: 'Verified' },
                    { id: 'action_required' as VerificationStatusType, label: 'Action Required' },
                  ].map((st) => {
                    const isCurrent = (activeWedding.verification?.status || 'not_started') === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          if (!activeWedding.id) return;
                          updateVerificationStatus(activeWedding.id, st.id);
                          showToast(`Switched demonstration verification status to "${st.label}"`);
                        }}
                        className={`p-3 rounded-xl border text-left text-xs font-semibold cursor-pointer transition-colors ${
                          isCurrent
                            ? 'bg-[#782F40] text-white border-[#782F40]'
                            : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1">
                <div className="font-bold">Strict Security &amp; Compliance Boundary (Step 2)</div>
                <p>
                  No Aadhaar details, PAN details, identity documents, bank account numbers, OTPs, or banking credentials are requested or collected. Real gift collection remains disabled until the payment provider has approved the business model and completed beneficiary verification.
                </p>
              </div>
            </div>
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
                        setPublicationStatus(activeWedding.id!, nextStatus);
                        showToast(
                          nextStatus === 'unpublished'
                            ? 'Website unpublished.'
                            : 'Website republished live!'
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
                    >
                      {activeWedding.publicationStatus === 'published'
                        ? 'Unpublish Website'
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
        </div>
      </div>
    </div>
  );
};
