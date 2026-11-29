import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Sparkles,
  LayoutGrid,
  FolderHeart,
  Edit3,
  Eye,
  Download,
  Share2,
  Undo2,
  Redo2,
  RotateCcw,
  Save,
  CheckCircle2,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Smartphone,
  Monitor,
  Maximize2,
  X,
  FileText,
  Image as ImageIcon,
  QrCode,
  ExternalLink,
  AlertTriangle,
  Printer,
  MessageCircle,
  Palette,
  Calendar,
  HeartHandshake,
  Users,
  ZoomIn,
  ZoomOut,
  Wand2,
  Layers,
  Film,
  Archive,
  History,
  Lock,
  Upload,
  Send,
  Gift,
  BookOpen,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  SavedWeddingCard,
  WEDDING_CARD_FORMATS,
  WEDDING_CARD_EVENT_CATEGORIES,
  WeddingCardEventCategory,
  WeddingCardFormatId,
  WeddingCardTemplateId,
  WeddingCardLayoutMode,
  CardFontStyleId,
  CardOrnamentStyleId,
  CardBorderStyleId,
  InvitationAnimationEffectId,
  InvitationQrTargetMode,
  VideoInvitationPreviewConfig,
  buildDefaultCardFromWedding,
  buildDefaultWhatsAppShareMessage,
  resolveCardTemplate,
  isValidDesignatedCouplePhoto,
  recommendCardLayoutMode,
  formatCleanCeremonyTitle,
} from '../data/weddingCardData';
import { SHAGUNLY_IMAGES } from '../data/shagunlyData';
import {
  getCelebrationProfile,
  formatHonoreeDisplayNames,
} from '../data/celebrationProfiles';
import {
  getDynamicCelebrationUrl,
  sanitizeUserText,
  formatDisplayWeddingUrl,
  isTemporaryDevelopmentUrl,
} from '../utils/slugEngine';
import { WeddingCardCanvasPreview } from './WeddingCardCanvasPreview';
import { TemplateGallery } from './TemplateGallery';
import {
  exportWeddingCardAsImage,
  exportWeddingCardAsClickablePdf,
  renderWeddingCardAsShareableFile,
  exportBatchGuestPersonalisedPdf,
} from '../utils/weddingCardExporter';
import {
  getGuestInvitedAttendees,
  normalizeGuestRecord,
} from '../data/membershipArchitecture';
import { buildGuestSpecificRsvpUrl } from '../utils/phase3QuotaEngine';
import {
  buildResolvedWebsiteStudioConfig,
  syncWebsiteThemeToWeddingCard,
} from '../utils/websiteStudioEngine';
import {
  INVITATION_ANIMATION_CATALOG,
  INVITATION_MUSIC_TRACKS,
  evaluateInvitationStudioEntitlements,
  isCardTemplateUnlocked,
  isInvitationAnimationUnlocked,
  normalizeCardLayers,
  reorderCardLayer,
  addCustomTextLayer,
  buildDefaultMultiPagesForCard,
  normalizeCardMultiPages,
  validateInvitationQrPayload,
  resolveInvitationQrPayload,
  buildBilingualInvitationCopy,
  createCardVersionSnapshot,
  restoreCardFromSnapshot,
  buildThankYouCardDraftFromContribution,
  validateThankYouCardPrivacy,
  generateGuestPersonalisedCardsBatch,
  computeHonestInvitationMetrics,
} from '../utils/advancedInvitationEngine';
import { uploadStudioImage } from '../services/cloudinary';
import { isChildRelatedCelebration } from '../utils/phase5EngagementEngine';

type StudioSubTab =
  | 'create'
  | 'templates'
  | 'saved-cards'
  | 'editor'
  | 'preview'
  | 'download-share'
  | 'bulk-invites'
  | 'thank-you';

type EditorLeftPanelSection =
  | 'couple-info'
  | 'layers'
  | 'events'
  | 'templates'
  | 'motion'
  | 'styling';

interface WeddingCardStudioProps {
  onOpenPublicWeddingWebsite: (slug: string) => void;
  onOpenWebInvitationCard?: (cardSlug: string) => void;
  onNotify: (msg: string) => void;
}

export const WeddingCardStudio: React.FC<WeddingCardStudioProps> = ({
  onOpenPublicWeddingWebsite,
  onOpenWebInvitationCard,
  onNotify,
}) => {
  const {
    activeWedding,
    activeMembership,
    membershipPlans,
    upgradePolicy,
    activeCoupleCards,
    cardTemplates,
    managedThemes,
    managedShagunMessages,
    managedQrCaptions,
    getGuestGroupsForWedding,
    saveWeddingCard,
    duplicateWeddingCard,
    renameWeddingCard,
    archiveWeddingCard,
    restoreWeddingCard,
    syncSingleCardWithWebsiteTheme,
    deleteWeddingCard,
    recordCardDownload,
    markGuestInvitationSharedManual,
    syncWebsiteThemeToCoupleCards,
  } = useTenant();

  const entitlements = evaluateInvitationStudioEntitlements(
    activeMembership,
    membershipPlans,
    upgradePolicy
  );
  const guestGroups = getGuestGroupsForWedding(activeWedding.id || '');
  const isChildCelebration = isChildRelatedCelebration({
    category: activeWedding.celebrationCategory,
    coupleNames: activeWedding.coupleNames,
  });
  const honestMetrics = computeHonestInvitationMetrics({
    cards: activeCoupleCards,
    guests: activeWedding.managedGuests || [],
  });

  const [studioTab, setStudioTab] = useState<StudioSubTab>('editor');
  const [leftSection, setLeftSection] = useState<EditorLeftPanelSection>('couple-info');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('mobile');
  const [mobileScreenWidth, setMobileScreenWidth] = useState<360 | 390 | 430>(390);
  const [previewZoomPercent, setPreviewZoomPercent] = useState<75 | 100 | 125 | 150>(100);
  const [fullscreenOpen, setFullscreenOpen] = useState<boolean>(false);
  const [activeMultiPageIndex, setActiveMultiPageIndex] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [reducedMotionPreview, setReducedMotionPreview] = useState<boolean>(false);
  const [savedStatusFilter, setSavedStatusFilter] = useState<
    'all' | 'published' | 'draft' | 'archived'
  >('all');
  const [isUploadingMedia, setIsUploadingMedia] = useState<boolean>(false);
  const [customLayerTextInput, setCustomLayerTextInput] = useState<string>('');
  const [newPageTitleInput, setNewPageTitleInput] = useState<string>('');
  const [newPageBodyInput, setNewPageBodyInput] = useState<string>('');
  const [versionLabelInput, setVersionLabelInput] = useState<string>('');

  // Bulk Personalisation state
  const [bulkGroupFilter, setBulkGroupFilter] = useState<string>('all');
  const [bulkPreviewGuestId, setBulkPreviewGuestId] = useState<string>('');

  // Smart Bahi-Khata Thank-You Card state
  const [selectedContributionId, setSelectedContributionId] = useState<string>(
    activeWedding.contributions?.[0]?.id || ''
  );
  const [selectedThankYouGuestId, setSelectedThankYouGuestId] = useState<string>(
    activeWedding.managedGuests?.[0]?.id || ''
  );
  const [thankYouLanguage, setThankYouLanguage] = useState<'en' | 'hi' | 'bilingual'>('en');
  const [thankYouCustomNote, setThankYouCustomNote] = useState<string>('');

  const activeProfile = getCelebrationProfile(activeWedding.celebrationCategory);
  const routePrefix = activeProfile.slug === 'wedding' ? 'w' : 'c';
  const defaultCardTitleForProfile = `${activeProfile.shortTag} Invitation`;

  // Active working card state + Undo/Redo history stack
  const [workingCard, setWorkingCard] = useState<SavedWeddingCard>(() => {
    if (activeCoupleCards.length > 0) {
      return activeCoupleCards[0];
    }
    return buildDefaultCardFromWedding(activeWedding, 'royal-heritage', defaultCardTitleForProfile);
  });

  const [historyStack, setHistoryStack] = useState<SavedWeddingCard[]>([]);
  const [redoStack, setRedoStack] = useState<SavedWeddingCard[]>([]);

  // Quick Create Modal / Panel state — Default 9:16 (1080 × 1920 px)
  const [newCardTitle, setNewCardTitle] = useState<string>(defaultCardTitleForProfile);
  const [newCardTemplateId, setNewCardTemplateId] =
    useState<WeddingCardTemplateId>('royal-heritage');
  const [newCardFormatId, setNewCardFormatId] =
    useState<WeddingCardFormatId>('portrait');

  // Rename state in Saved Cards
  const [renamingCardId, setRenamingCardId] = useState<string | null>(null);
  const [renameTitleInput, setRenameTitleInput] = useState<string>('');

  // New Ceremony Event form state
  const [newEventCategory, setNewEventCategory] =
    useState<WeddingCardEventCategory>('Sangeet');
  const [newEventName, setNewEventName] = useState<string>('');
  const [newEventDate, setNewEventDate] = useState<string>(activeWedding.weddingDate);
  const [newEventTime, setNewEventTime] = useState<string>('7:00 PM Onwards');
  const [newEventVenue, setNewEventVenue] = useState<string>(
    activeWedding.privacy?.hideVenue ? '' : activeWedding.venue
  );
  const [newEventDressCode, setNewEventDressCode] = useState<string>('Royal Indian Festive');
  const [newEventDescription, setNewEventDescription] = useState<string>('');
  const [selectedPersonalisedGuestId, setSelectedPersonalisedGuestId] = useState<string>('');

  // Re-sync workingCard when active celebration tenant switches
  useEffect(() => {
    const coupleCards = activeCoupleCards;
    if (coupleCards.length > 0) {
      setWorkingCard(coupleCards[0]);
    } else {
      setWorkingCard(
        buildDefaultCardFromWedding(activeWedding, 'royal-heritage', defaultCardTitleForProfile)
      );
    }
    setNewCardTitle(defaultCardTitleForProfile);
    setSelectedContributionId(activeWedding.contributions?.[0]?.id || '');
    setSelectedThankYouGuestId(activeWedding.managedGuests?.[0]?.id || '');
    setHistoryStack([]);
    setRedoStack([]);
  }, [activeWedding.id]);

  // Keep personalisedWebsiteUrl synced to active celebration's dynamic URL
  const coupleDynamicUrl = getDynamicCelebrationUrl(
    activeWedding.slug,
    routePrefix
  );
  useEffect(() => {
    if (
      workingCard.weddingSlug === activeWedding.slug &&
      workingCard.personalisedWebsiteUrl !== coupleDynamicUrl
    ) {
      setWorkingCard((prev) => ({
        ...prev,
        personalisedWebsiteUrl: coupleDynamicUrl,
        whatsAppMessage: buildDefaultWhatsAppShareMessage(
          prev.coupleNamesDisplay || activeWedding.coupleNames,
          coupleDynamicUrl
        ),
      }));
    }
  }, [activeWedding.slug, coupleDynamicUrl]);

  const updateCardWithHistory = useCallback(
    (updater: (prev: SavedWeddingCard) => SavedWeddingCard) => {
      setWorkingCard((prev) => {
        const next = updater(prev);
        setHistoryStack((h) => [...h.slice(-24), prev]);
        setRedoStack([]);
        return next;
      });
    },
    []
  );

  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setHistoryStack((h) => h.slice(0, -1));
    setRedoStack((r) => [workingCard, ...r]);
    setWorkingCard(previous);
    onNotify('Undid last wedding card change.');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    setRedoStack((r) => r.slice(1));
    setHistoryStack((h) => [...h, workingCard]);
    setWorkingCard(next);
    onNotify('Redid wedding card change.');
  };

  const handleResetToTemplateDefaults = () => {
    const tpl = resolveCardTemplate(workingCard.templateId, cardTemplates);
    updateCardWithHistory((prev) => ({
      ...prev,
      backgroundColor: tpl.backgroundColor,
      secondaryBgColor: tpl.secondaryBgColor,
      primaryTextColor: tpl.primaryTextColor,
      secondaryTextColor: tpl.secondaryTextColor,
      accentGoldColor: tpl.accentGoldColor,
      websiteUrlTextColor: tpl.urlTextColor,
      fontStyle: tpl.fontStyle,
      ornamentStyle: tpl.ornamentStyle,
      borderStyle: tpl.borderStyle,
      fontSizeScale: 'medium',
      showFloralIllustrations: true,
    }));
    onNotify(`Reset visual styles to original "${tpl.name}" template defaults.`);
  };

  const handleApplyTemplate = (templateId: WeddingCardTemplateId) => {
    const tpl = resolveCardTemplate(templateId, cardTemplates);
    const access = isCardTemplateUnlocked({
      template: tpl,
      entitlements,
      existingCardTemplateId: workingCard.templateId,
    });
    if (!access.unlocked) {
      onNotify(
        access.reason ||
          `"${tpl.name}" unlocks on ${access.requiredTierLabel}. You can preview it anytime in Explore Templates.`
      );
      return;
    }
    updateCardWithHistory((prev) => ({
      ...prev,
      templateId: tpl.id,
      backgroundColor: tpl.backgroundColor,
      secondaryBgColor: tpl.secondaryBgColor,
      primaryTextColor: tpl.primaryTextColor,
      secondaryTextColor: tpl.secondaryTextColor,
      accentGoldColor: tpl.accentGoldColor,
      websiteUrlTextColor: tpl.urlTextColor,
      fontStyle: tpl.fontStyle,
      ornamentStyle: tpl.ornamentStyle,
      borderStyle: tpl.borderStyle,
      sectionAlignment: tpl.layoutVariant === 'modern-asymmetric' ? 'left' : 'center',
      animationConfig: tpl.defaultAnimationEffect
        ? {
            enabled: prev.animationConfig?.enabled ?? true,
            effectId: tpl.defaultAnimationEffect,
            durationMs: prev.animationConfig?.durationMs ?? 700,
            reducedMotionFallback: prev.animationConfig?.reducedMotionFallback ?? true,
          }
        : prev.animationConfig,
    }));
    onNotify(`Applied "${tpl.name}" template with its distinct layout, typography, and motifs.`);
  };

  const handleSetLayoutMode = (mode: WeddingCardLayoutMode) => {
    updateCardWithHistory((prev) => ({
      ...prev,
      layoutMode: mode,
      cardMode: mode === 'multi-page' ? 'multi-page' : 'single-page',
      formatId:
        mode === 'multi-page'
          ? 'multi-page'
          : prev.formatId === 'multi-page'
          ? 'portrait'
          : prev.formatId,
      showEventsSection: mode === 'compact' ? false : true,
      multiPages:
        mode === 'multi-page' && (!prev.multiPages || prev.multiPages.length === 0)
          ? buildDefaultMultiPagesForCard(prev, entitlements.maxMultiPageCount)
          : prev.multiPages,
    }));
    const label =
      mode === 'compact'
        ? 'Compact Invitation (Single-Event Mobile Layout)'
        : mode === 'multi-page'
        ? `Multi-Page Invitation (Up to ${entitlements.maxMultiPageCount} Pages · Cover, Ceremonies & Shagun QR)`
        : 'Detailed Invitation (Full Sections A–F)';
    onNotify(`Switched layout mode to ${label}.`);
  };

  const handleCreateNewAutoPopulatedCard = (
    templateIdOverride?: WeddingCardTemplateId,
    titleOverride?: string
  ) => {
    const tplId = templateIdOverride || newCardTemplateId || 'royal-heritage';
    const tpl = resolveCardTemplate(tplId, cardTemplates);
    const access = isCardTemplateUnlocked({
      template: tpl,
      entitlements,
    });
    if (!access.unlocked) {
      onNotify(access.reason || `"${tpl.name}" requires ${access.requiredTierLabel}.`);
      return;
    }
    const title = sanitizeUserText(titleOverride || newCardTitle || 'Celebration Invitation', 100);
    const freshCard = buildDefaultCardFromWedding(activeWedding, tplId, title);
    freshCard.formatId = newCardFormatId;
    freshCard.cardMode = newCardFormatId === 'multi-page' ? 'multi-page' : 'single-page';
    freshCard.layoutMode =
      newCardFormatId === 'multi-page'
        ? 'multi-page'
        : freshCard.events.length <= 1
        ? 'compact'
        : 'detailed';
    if (freshCard.cardMode === 'multi-page') {
      freshCard.multiPages = buildDefaultMultiPagesForCard(
        freshCard,
        entitlements.maxMultiPageCount
      );
    }
    const saved = saveWeddingCard(freshCard, false);
    setWorkingCard(saved);
    setHistoryStack([]);
    setRedoStack([]);
    setStudioTab('editor');
    onNotify(
      `Created "${saved.cardTitle}" (9:16 WhatsApp format) auto-populated with ${activeWedding.coupleNames}'s details and /${routePrefix}/${activeWedding.slug} QR code!`
    );
  };

  const handleSaveCard = (asDraft: boolean) => {
    const qrSafety = validateInvitationQrPayload(workingCard.personalisedWebsiteUrl);
    if (!qrSafety.safe) {
      onNotify(qrSafety.reason || 'Invalid QR destination URL blocked.');
      return;
    }
    const toSave: SavedWeddingCard = {
      ...workingCard,
      status: asDraft ? 'draft' : 'published',
      savedVersions: [
        ...(workingCard.savedVersions || []).slice(-9),
        createCardVersionSnapshot(
          { ...workingCard, status: asDraft ? 'draft' : 'published' },
          asDraft ? 'Saved Draft' : 'Published Revision'
        ),
      ],
    };
    const saved = saveWeddingCard(toSave, asDraft);
    setWorkingCard(saved);
    onNotify(
      asDraft
        ? `Saved "${saved.cardTitle}" as a private draft (with version snapshot).`
        : `Saved & published "${saved.cardTitle}" for ${activeWedding.coupleNames}!`
    );
  };

  const handleSelectShagunOption = (optionId: string) => {
    const found = managedShagunMessages.find((m) => m.id === optionId);
    updateCardWithHistory((prev) => ({
      ...prev,
      selectedShagunOptionId: optionId,
      shagunRequestMessage:
        optionId === 'option-7'
          ? prev.shagunRequestMessage
          : found?.message || prev.shagunRequestMessage,
      languageMode: found?.language === 'hi' ? 'bilingual' : prev.languageMode,
    }));
  };

  const handleAddCeremonyEvent = () => {
    const title = formatCleanCeremonyTitle(sanitizeUserText(newEventName || newEventCategory, 100));
    if (!title) return;
    const item = {
      id: `card_evt_${Date.now().toString(36)}`,
      category: newEventCategory,
      eventName: title,
      date: sanitizeUserText(newEventDate, 60) || activeWedding.weddingDate,
      time: sanitizeUserText(newEventTime, 60) || '6:00 PM Onwards',
      venue: sanitizeUserText(newEventVenue, 140),
      dressCode: sanitizeUserText(newEventDressCode, 100),
      description: sanitizeUserText(newEventDescription, 240),
    };
    updateCardWithHistory((prev) => ({
      ...prev,
      events: [...prev.events, item],
      showEventsSection: true,
    }));
    setNewEventName('');
    setNewEventDescription('');
    onNotify(`Added "${item.eventName}" ceremony to this invitation card.`);
  };

  const handleRemoveCeremonyEvent = (eventId: string) => {
    updateCardWithHistory((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== eventId),
    }));
  };

  const handleReorderCeremonyEvent = (eventId: string, dir: 'up' | 'down') => {
    updateCardWithHistory((prev) => {
      const idx = prev.events.findIndex((e) => e.id === eventId);
      if (idx === -1) return prev;
      const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.events.length) return prev;
      const copy = [...prev.events];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return { ...prev, events: copy };
    });
  };

  const effectiveAllowBrandingRemoval =
    entitlements.canRemoveBranding && Boolean(workingCard.hideShagunShriBranding);
  const exportOptions = {
    allowBrandingRemoval: effectiveAllowBrandingRemoval,
    maxMultiPages: entitlements.maxMultiPageCount,
  };

  // Dedicated 1080 × 1920 WhatsApp JPG export
  const handleExportWhatsAppJpg = async () => {
    setIsExporting(true);
    try {
      await exportWeddingCardAsImage(
        workingCard,
        'jpg',
        cardTemplates,
        activeMultiPageIndex,
        true,
        exportOptions
      );
      recordCardDownload(workingCard.id);
      onNotify(
        'Downloaded WhatsApp-optimised 1080 × 1920 JPG invitation card with scannable QR code & website link!'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportImage = async (fmt: 'png' | 'jpg') => {
    setIsExporting(true);
    try {
      await exportWeddingCardAsImage(
        workingCard,
        fmt,
        cardTemplates,
        activeMultiPageIndex,
        false,
        exportOptions
      );
      recordCardDownload(workingCard.id);
      onNotify(
        `Downloaded high-resolution ${fmt.toUpperCase()} invitation card with scannable QR code & readable URL!`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      await exportWeddingCardAsClickablePdf(workingCard, cardTemplates, exportOptions);
      recordCardDownload(workingCard.id);
      onNotify(
        `Downloaded PDF invitation with clickable ${workingCard.personalisedWebsiteUrl} link & scannable QR code!`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPrintableFormat = async (printableFmt: 'printable-a5' | 'printable-a4') => {
    setIsExporting(true);
    try {
      const printableCard: SavedWeddingCard = {
        ...workingCard,
        formatId: printableFmt,
      };
      await exportWeddingCardAsClickablePdf(printableCard, cardTemplates, exportOptions);
      recordCardDownload(workingCard.id);
      onNotify(
        `Downloaded print-ready ${printableFmt === 'printable-a4' ? 'A4' : 'A5'} PDF invitation!`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleCloudinaryMediaUpload = async (
    file: File | undefined,
    targetField: 'couplePhotoUrl' | 'customStickerUrl'
  ) => {
    if (!file || !activeWedding.id) return;
    setIsUploadingMedia(true);
    try {
      const result = await uploadStudioImage({
        fileOrUrl: file,
        weddingId: activeWedding.id,
        category: targetField === 'couplePhotoUrl' ? 'portrait' : 'gallery',
      });
      updateCardWithHistory((prev) => ({
        ...prev,
        [targetField]: result.url,
        ...(targetField === 'couplePhotoUrl' ? { showCouplePhoto: true } : {}),
      }));
      onNotify(
        result.message ||
          `Uploaded ${targetField === 'couplePhotoUrl' ? 'portrait' : 'ceremonial motif'} via isolated ShagunShri Cloudinary pipeline.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const isWebsitePrivateOrUnpublished =
    activeWedding.publicationStatus === 'unpublished' ||
    activeWedding.publicationStatus === 'draft' ||
    activeWedding.publicationStatus === 'suspended' ||
    activeWedding.privacy?.visibility === 'private';

  const webInvitationPath = `/card/${workingCard.cardSlug}`;
  const fullWebInvitationUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${webInvitationPath}`
      : `https://shagunshri.in${webInvitationPath}`;

  const handleCopyWeddingWebsiteLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(workingCard.personalisedWebsiteUrl);
      onNotify(`Copied wedding website link: ${workingCard.personalisedWebsiteUrl}`);
    }
  };

  const handleCopyWebInvitationLink = () => {
    if (isWebsitePrivateOrUnpublished) {
      onNotify(
        'Cannot share public invitation link while your wedding website is private or unpublished.'
      );
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fullWebInvitationUrl);
      onNotify(`Copied web-based digital wedding invitation link: ${fullWebInvitationUrl}`);
    }
  };

  const handleShareViaWhatsApp = async () => {
    if (isWebsitePrivateOrUnpublished) {
      onNotify(
        'Please publish your wedding website and set visibility to Public or Unlisted before sharing public links.'
      );
      return;
    }
    if (selectedPersonalisedGuestId && activeWedding.id) {
      markGuestInvitationSharedManual(activeWedding.id, selectedPersonalisedGuestId);
    }
    const textToShare =
      workingCard.whatsAppMessage ||
      buildDefaultWhatsAppShareMessage(
        workingCard.coupleNamesDisplay,
        workingCard.personalisedWebsiteUrl
      );

    // 1. Try native mobile Web Share API with the rendered 1080×1920 wedding card image file + accompanying message
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const cardFile = await renderWeddingCardAsShareableFile(
          workingCard,
          cardTemplates
        );
        if (
          cardFile &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [cardFile] })
        ) {
          await navigator.share({
            title: `${workingCard.coupleNamesDisplay} — Wedding Invitation`,
            text: textToShare,
            files: [cardFile],
          });
          onNotify('Shared 1080×1920 wedding card image and clickable website link!');
          return;
        }
        await navigator.share({
          title: `${workingCard.coupleNamesDisplay} — Wedding Invitation`,
          text: textToShare,
          url: workingCard.personalisedWebsiteUrl,
        });
        onNotify('Shared wedding invitation via device sharing!');
        return;
      } catch {
        // Fallback to WhatsApp URL below
      }
    }

    const encoded = encodeURIComponent(textToShare);
    window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
    onNotify(
      'Opened WhatsApp with your invitation message and clickable wedding website URL!'
    );
  };

  const enabledTemplates = cardTemplates
    .filter((t) => t.isEnabled || t.id === workingCard.templateId)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  // Strict couple photo filter: never allow wishlist product/appliance images
  const availablePhotos = Array.from(
    new Set(
      [
        activeWedding.coupleImage,
        activeWedding.heroImage,
        ...(activeWedding.gallery || []).map((g) => g.url),
        SHAGUNLY_IMAGES.demoCouple,
        SHAGUNLY_IMAGES.heroWedding,
        SHAGUNLY_IMAGES.themePalace,
      ].filter((url) => isValidDesignatedCouplePhoto(url, activeWedding))
    )
  );

  // Automatic layout mode recommendation
  const layoutRecommendation = recommendCardLayoutMode(workingCard);
  const currentEffectiveLayoutMode: WeddingCardLayoutMode =
    workingCard.cardMode === 'multi-page' || workingCard.formatId === 'multi-page'
      ? 'multi-page'
      : workingCard.layoutMode || 'detailed';

  const cleanDisplayUrl = formatDisplayWeddingUrl(workingCard.personalisedWebsiteUrl);
  const isDevPreviewUrl = isTemporaryDevelopmentUrl(workingCard.personalisedWebsiteUrl);

  return (
    <div className="space-y-6 pb-20 sm:pb-8">
      {/* Studio Header & 6 Primary Sub-Navigation Options */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#782F40] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#9C6A2C]" />
              <span>ShagunShri Digital Invitation Studio · Shagun se sapno tak...</span>
            </div>
            <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
              Invitation Card Studio — {activeWedding.coupleNames}
            </h1>
            <p className="text-xs sm:text-sm text-[#262626]/75">
              Mobile &amp; WhatsApp Optimised (Default 9:16 · 1080 × 1920 px). Auto-populated from{' '}
              <code>/{routePrefix}/{activeWedding.slug}</code> ({activeProfile.shortTag}) without modifying your website data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportWhatsAppJpg}
              disabled={isExporting}
              className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download for WhatsApp (1080×1920 JPG)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveCard(true)}
              className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-xs font-semibold text-[#262626] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-[#782F40]" />
              <span>Save as Draft</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveCard(false)}
              className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#E4D5C3]" />
              <span>Save Card</span>
            </button>
          </div>
        </div>

        {/* Privacy Warning Banner if Wedding Website is Private or Unpublished */}
        {isWebsitePrivateOrUnpublished && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>Privacy &amp; Publication Guard Active:</strong> Your wedding website (
              <code>/w/{activeWedding.slug}</code>) is currently set to{' '}
              <strong>
                {activeWedding.privacy?.visibility === 'private'
                  ? 'Private'
                  : activeWedding.publicationStatus}
              </strong>
              . You can design and save card drafts, but public web invitation sharing links are
              disabled until your wedding website is published and set to Public or Unlisted.
            </div>
          </div>
        )}

        {/* Hidden Venue Privacy Notice */}
        {activeWedding.privacy?.hideVenue && (
          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/80 flex items-center justify-between gap-3">
            <span>
              <strong>Privacy Protection:</strong> Because &ldquo;Hide Venue Publicly&rdquo; is
              enabled in your website privacy settings, your venue was not auto-included on this
              card. You may optionally enter a card-specific venue below.
            </span>
          </div>
        )}

        {/* Phase 8 Studio Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E4D5C3]">
          {[
            { id: 'create' as StudioSubTab, label: 'Create Card', icon: Plus },
            {
              id: 'templates' as StudioSubTab,
              label: `Explore Templates (${enabledTemplates.length})`,
              icon: LayoutGrid,
            },
            {
              id: 'saved-cards' as StudioSubTab,
              label: `Saved Cards (${activeCoupleCards.length})`,
              icon: FolderHeart,
            },
            { id: 'editor' as StudioSubTab, label: 'Edit Card', icon: Edit3 },
            { id: 'preview' as StudioSubTab, label: 'Preview & Motion', icon: Eye },
            { id: 'download-share' as StudioSubTab, label: 'Download & Share', icon: Share2 },
            { id: 'bulk-invites' as StudioSubTab, label: 'Bulk Guest Invites', icon: Send },
            { id: 'thank-you' as StudioSubTab, label: 'Thank-You Cards', icon: Gift },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = studioTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStudioTab(tab.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#782F40] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] text-[#262626] hover:bg-[#E4D5C3]/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          TAB 1: CREATE WEDDING CARD (Zero Re-Entry Auto-Population Wizard)
      ===================================================================== */}
      {studioTab === 'create' && (
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 sm:p-8 space-y-6">
          <div className="max-w-2xl space-y-1.5">
            <div className="text-xs font-semibold text-[#782F40]">
              Automatic {activeProfile.shortTag} Information Population · Default 9:16 (1080 × 1920 px)
            </div>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
              Create a New Digital Invitation Card
            </h2>
            <p className="text-xs sm:text-sm text-[#262626]/75">
              We automatically populate your honoree names, celebration date, schedule,
              cover photo, scannable QR code, and clean <code>{cleanDisplayUrl}</code> link.
              Just choose a card title, template, and format to begin.
            </p>
          </div>

          {/* Summary of Auto-Fetched Celebration Data */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-[#9C6A2C] font-semibold">Auto-Fetched Honoree / Host</div>
              <div className="font-bold text-[#262626] mt-0.5">{activeWedding.coupleNames}</div>
            </div>
            <div>
              <div className="text-[#9C6A2C] font-semibold">Celebration Date &amp; City</div>
              <div className="font-bold text-[#262626] mt-0.5">
                {activeWedding.weddingDate} · {activeWedding.city}
              </div>
            </div>
            <div>
              <div className="text-[#9C6A2C] font-semibold">Displayed Card Website URL</div>
              <div className="font-mono font-bold text-[#782F40] mt-0.5 truncate">
                {cleanDisplayUrl}
              </div>
            </div>
            <div>
              <div className="text-[#9C6A2C] font-semibold">Default Format</div>
              <div className="font-bold text-[#262626] mt-0.5">
                9:16 Portrait (1080 × 1920 px)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#262626] mb-1.5">
                Card Title / Occasion
              </label>
              <input
                type="text"
                value={newCardTitle}
                onChange={(e) => setNewCardTitle(e.target.value)}
                placeholder="e.g. Main Wedding Invitation, Sangeet Invitation"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C3] text-xs bg-white"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  'Main Wedding Invitation',
                  'Reception Invitation',
                  'Haldi & Mehendi Invitation',
                  'Sangeet Night Invitation',
                  'Family Hindi Invitation',
                  'Digital Shagun Invitation',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNewCardTitle(preset)}
                    className="px-2 py-1 rounded bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[11px] text-[#782F40] font-medium cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#262626] mb-1.5">
                Select Starting Template ({enabledTemplates.length} Templates)
              </label>
              <select
                value={newCardTemplateId}
                onChange={(e) => setNewCardTemplateId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C3] text-xs bg-white"
              >
                {enabledTemplates.map((t) => {
                  const access = isCardTemplateUnlocked({ template: t, entitlements });
                  return (
                    <option key={t.id} value={t.id} disabled={!access.unlocked}>
                      {t.name} — {t.category} ({access.unlocked ? access.requiredTierLabel : `Locked · ${access.requiredTierLabel}`})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#262626] mb-1.5">
                Card Format &amp; Dimensions
              </label>
              <select
                value={newCardFormatId}
                onChange={(e) => setNewCardFormatId(e.target.value as WeddingCardFormatId)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C3] text-xs bg-white"
              >
                {WEDDING_CARD_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.dimensionsLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleCreateNewAutoPopulatedCard()}
              className="px-6 py-3 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create &amp; Open in Card Studio Editor</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: EXPLORE TEMPLATES (33+ Tiered Templates with Preview & Entitlement Gate)
      ===================================================================== */}
      {studioTab === 'templates' && (
        <TemplateGallery
          templates={cardTemplates}
          selectedTemplateId={workingCard.templateId}
          workingCard={workingCard}
          coupleNames={activeWedding.coupleNames}
          weddingDate={activeWedding.weddingDate}
          city={activeWedding.city}
          personalisedWebsiteUrl={coupleDynamicUrl}
          celebrationCategory={activeWedding.celebrationCategory}
          entitlements={entitlements}
          onSelectTemplate={(templateId) => {
            handleApplyTemplate(templateId);
            setStudioTab('editor');
          }}
          onCreateNewCardWithTemplate={(templateId, title) =>
            handleCreateNewAutoPopulatedCard(templateId, title)
          }
          onOpenWeddingWebsite={() => onOpenPublicWeddingWebsite(activeWedding.slug)}
          onRequestUpgradeNotice={(msg) => onNotify(msg)}
        />
      )}

      {/* =====================================================================
          TAB 3: MY SAVED CARDS (Draft / Published / Archived Multi-Card Lifecycle)
      ===================================================================== */}
      {studioTab === 'saved-cards' && (
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#782F40]">
                Tenant-Isolated Saved Cards for {activeWedding.coupleNames} (/{routePrefix}/{activeWedding.slug})
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
                My Saved Invitation Cards ({activeCoupleCards.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'published', 'draft', 'archived'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSavedStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    savedStatusFilter === st
                      ? 'bg-[#782F40] text-white'
                      : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3]'
                  }`}
                >
                  {st}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setStudioTab('create')}
                className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Additional Card</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeCoupleCards
              .filter((c) => savedStatusFilter === 'all' || c.status === savedStatusFilter)
              .map((savedCard) => {
                const tpl = resolveCardTemplate(savedCard.templateId, cardTemplates);
                const isCurrent = workingCard.id === savedCard.id;

                return (
                  <div
                    key={savedCard.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                      isCurrent
                        ? 'border-[#782F40] bg-[#FAF7F2]/60'
                        : 'border-[#E4D5C3] bg-white'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        {renamingCardId === savedCard.id ? (
                          <div className="flex items-center gap-1.5 w-full">
                            <input
                              type="text"
                              value={renameTitleInput}
                              onChange={(e) => setRenameTitleInput(e.target.value)}
                              className="flex-1 px-2.5 py-1 rounded border border-[#782F40] text-xs bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                renameWeddingCard(savedCard.id, renameTitleInput);
                                if (workingCard.id === savedCard.id) {
                                  setWorkingCard((prev) => ({
                                    ...prev,
                                    cardTitle: renameTitleInput,
                                  }));
                                }
                                setRenamingCardId(null);
                                onNotify('Renamed invitation card.');
                              }}
                              className="px-2.5 py-1 rounded bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <div>
                            <h3 className="font-serif-luxury text-xl font-bold text-[#262626]">
                              {savedCard.cardTitle}
                            </h3>
                            <div className="text-[11px] text-[#9C6A2C] font-medium">
                              Template: {tpl.name} · {savedCard.formatId} ·{' '}
                              <span
                                className={`uppercase font-bold ${
                                  savedCard.status === 'published'
                                    ? 'text-emerald-800'
                                    : savedCard.status === 'archived'
                                      ? 'text-amber-800'
                                      : 'text-[#782F40]'
                                }`}
                              >
                                {savedCard.status}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Mini Card Color Preview Header */}
                      <div
                        className="p-4 rounded-xl border text-center space-y-1"
                        style={{
                          backgroundColor: savedCard.backgroundColor,
                          color: savedCard.primaryTextColor,
                          borderColor: savedCard.accentGoldColor,
                        }}
                      >
                        <div className="font-serif-luxury text-lg font-bold">
                          {savedCard.coupleNamesDisplay}
                        </div>
                        <div className="text-[11px] opacity-85">{savedCard.weddingDate}</div>
                        <div className="text-[10px] font-mono truncate pt-1">
                          {formatDisplayWeddingUrl(savedCard.personalisedWebsiteUrl)}
                        </div>
                      </div>

                      <div className="text-[11px] text-[#262626]/70 flex items-center justify-between tabular-nums">
                        <span>Downloads: {savedCard.downloadsCount || 0}</span>
                        <span>·</span>
                        <span>Public Link Views: {savedCard.invitationVisitsCount || 0}</span>
                      </div>
                    </div>

                    {/* Card Actions: Edit, Rename, Duplicate, Archive/Restore, Download, Delete */}
                    <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setWorkingCard(savedCard);
                            setStudioTab('editor');
                          }}
                          className="py-2 px-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Card</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setWorkingCard(savedCard);
                            setStudioTab('download-share');
                          }}
                          className="py-2 px-3 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5 text-[#782F40]" />
                          <span>Download / Share</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingCardId(savedCard.id);
                            setRenameTitleInput(savedCard.cardTitle);
                          }}
                          className="flex-1 py-1.5 px-2 rounded bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 text-[11px] font-semibold text-[#262626] cursor-pointer"
                        >
                          Rename
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const copy = duplicateWeddingCard(savedCard.id);
                            if (copy) {
                              onNotify(`Duplicated "${savedCard.cardTitle}"!`);
                            }
                          }}
                          className="flex-1 py-1.5 px-2 rounded bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 text-[11px] font-semibold text-[#262626] cursor-pointer"
                        >
                          Duplicate
                        </button>

                        {savedCard.status !== 'archived' ? (
                          <button
                            type="button"
                            onClick={() => {
                              const archived = archiveWeddingCard(savedCard.id);
                              if (archived && workingCard.id === savedCard.id) {
                                setWorkingCard(archived);
                              }
                              onNotify(
                                `Archived "${savedCard.cardTitle}". Public link access is now disabled.`
                              );
                            }}
                            className="py-1.5 px-2 rounded bg-amber-50 hover:bg-amber-100 text-[11px] font-semibold text-amber-900 inline-flex items-center gap-1 cursor-pointer"
                            title="Archive Card"
                          >
                            <Archive className="w-3 h-3" />
                            <span>Archive</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const restored = restoreWeddingCard(savedCard.id, 'draft');
                              if (restored && workingCard.id === savedCard.id) {
                                setWorkingCard(restored);
                              }
                              onNotify(`Restored "${savedCard.cardTitle}" as a Draft.`);
                            }}
                            className="py-1.5 px-2 rounded bg-emerald-50 hover:bg-emerald-100 text-[11px] font-semibold text-emerald-900 cursor-pointer"
                          >
                            Restore
                          </button>
                        )}

                        {onOpenWebInvitationCard && savedCard.status === 'published' && (
                          <button
                            type="button"
                            onClick={() => onOpenWebInvitationCard(savedCard.cardSlug)}
                            className="py-1.5 px-2 rounded bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 text-[11px] font-semibold text-[#782F40] cursor-pointer"
                          >
                            Web View
                          </button>
                        )}

                        {activeCoupleCards.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteWeddingCard(savedCard.id);
                              onNotify(`Deleted "${savedCard.cardTitle}".`);
                            }}
                            className="p-1.5 rounded bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                            title="Delete Card"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: EDIT WEDDING CARD (Mobile-First 3-Panel Designer)
      ===================================================================== */}
      {studioTab === 'editor' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL (4 Cols): Templates & Customisation Controls */}
          <div className="xl:col-span-4 bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-5">
            {/* Automatic Layout Mode Selector + Recommendation Banner */}
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#782F40] flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-[#9C6A2C]" />
                  <span>Card Layout Mode</span>
                </span>
                <span className="text-[10px] font-semibold text-[#9C6A2C]">
                  9:16 Mobile Optimised
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'compact' as WeddingCardLayoutMode, label: 'Compact' },
                  { id: 'detailed' as WeddingCardLayoutMode, label: 'Detailed' },
                  { id: 'multi-page' as WeddingCardLayoutMode, label: 'Multi-Page' },
                ].map((m) => {
                  const active = currentEffectiveLayoutMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSetLayoutMode(m.id)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#782F40] text-white'
                          : 'bg-white text-[#262626] border border-[#E4D5C3] hover:border-[#782F40]/40'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {currentEffectiveLayoutMode !== layoutRecommendation.recommendedMode && (
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950 flex items-center justify-between gap-2">
                  <span className="leading-snug">{layoutRecommendation.reason}</span>
                  <button
                    type="button"
                    onClick={() => handleSetLayoutMode(layoutRecommendation.recommendedMode)}
                    className="px-2 py-1 rounded bg-[#782F40] text-white text-[10px] font-semibold shrink-0 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            {/* Sub-tab selector inside Left Panel (6 Phase 8 Studio Controls) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-1.5 p-1 bg-[#FAF7F2] rounded-xl border border-[#E4D5C3]">
              {[
                { id: 'couple-info' as EditorLeftPanelSection, label: '1. Wording & Media', icon: Users },
                { id: 'layers' as EditorLeftPanelSection, label: '2. Layers & Brand', icon: Layers },
                { id: 'events' as EditorLeftPanelSection, label: '3. Ceremonies & Pages', icon: Calendar },
                { id: 'templates' as EditorLeftPanelSection, label: `4. Templates (${enabledTemplates.length})`, icon: LayoutGrid },
                { id: 'motion' as EditorLeftPanelSection, label: '5. Motion & Video', icon: Film },
                { id: 'styling' as EditorLeftPanelSection, label: '6. QR, Style & Versions', icon: Palette },
              ].map((sec) => {
                const Icon = sec.icon;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setLeftSection(sec.id)}
                    className={`py-2 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      leftSection === sec.id
                        ? 'bg-[#782F40] text-white shadow-2xs'
                        : 'text-[#262626]/75 hover:text-[#782F40]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{sec.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Section 1: Couple Names, Parents, Bilingual Wording, Date, Venue & Cloudinary Photo */}
            {leftSection === 'couple-info' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#782F40]">
                    Sections A–C: Opening, Honoree &amp; Bilingual Copy
                  </div>
                  <div className="inline-flex rounded-lg border border-[#E4D5C3] bg-[#FAF7F2] p-0.5 text-[10px]">
                    {(['en', 'hi', 'bilingual'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          const presets = buildBilingualInvitationCopy({
                            languageMode: lang,
                            celebrationCategory: activeWedding.celebrationCategory,
                            exactHonoreeNames: workingCard.coupleNamesDisplay,
                          });
                          updateCardWithHistory((prev) => ({
                            ...prev,
                            languageMode: lang,
                            auspiciousInvocation: presets.auspiciousHeader,
                            shagunSectionTitle: presets.shagunHeading,
                            fontStyle: lang === 'en' ? prev.fontStyle : 'devanagari-classic',
                          }));
                          onNotify(`Applied ${lang === 'hi' ? 'Hindi Devanagari' : lang === 'bilingual' ? 'Bilingual EN+HI' : 'English'} presets.`);
                        }}
                        className={`px-2 py-1 rounded font-semibold uppercase cursor-pointer ${
                          workingCard.languageMode === lang
                            ? 'bg-[#782F40] text-white'
                            : 'text-[#262626]'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    Card Title (For Saved Cards List)
                  </label>
                  <input
                    type="text"
                    value={workingCard.cardTitle}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({ ...prev, cardTitle: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                  />
                </div>

                {/* Section A: Optional Religious or Cultural Greeting */}
                <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-[#262626]">
                      Show Religious / Cultural Greeting (Section A)
                    </label>
                    <input
                      type="checkbox"
                      checked={workingCard.showAuspiciousInvocation !== false}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          showAuspiciousInvocation: e.target.checked,
                        }))
                      }
                      className="accent-[#782F40] cursor-pointer"
                    />
                  </div>
                  {workingCard.showAuspiciousInvocation !== false && (
                    <input
                      type="text"
                      value={workingCard.auspiciousInvocation}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          auspiciousInvocation: e.target.value,
                        }))
                      }
                      placeholder="e.g. || श्री गणेशाय नमः || or Warm Celebration Greetings"
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      {activeProfile.honoreeOneLabel}
                    </label>
                    <input
                      type="text"
                      value={workingCard.partnerOneName}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          partnerOneName: val,
                          coupleNamesDisplay: formatHonoreeDisplayNames(
                            val,
                            prev.partnerTwoName,
                            activeWedding.celebrationCategory
                          ),
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      {activeProfile.honoreeTwoLabel}
                    </label>
                    <input
                      type="text"
                      value={workingCard.partnerTwoName}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          partnerTwoName: val,
                          coupleNamesDisplay: formatHonoreeDisplayNames(
                            prev.partnerOneName,
                            val,
                            activeWedding.celebrationCategory
                          ),
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    Displayed Headline (Supports English or Hindi: e.g. आरव संग अनन्या)
                  </label>
                  <input
                    type="text"
                    value={workingCard.coupleNamesDisplay}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        coupleNamesDisplay: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Partner 1 Parents / Family
                    </label>
                    <input
                      type="text"
                      value={workingCard.partnerOneParents}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          partnerOneParents: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Partner 2 Parents / Family
                    </label>
                    <input
                      type="text"
                      value={workingCard.partnerTwoParents}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          partnerTwoParents: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    Family Host Line
                  </label>
                  <input
                    type="text"
                    value={workingCard.familyHostLine}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        familyHostLine: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    Short Invitation Message
                  </label>
                  <textarea
                    rows={2}
                    value={workingCard.invitationWording}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        invitationWording: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Celebration Date
                    </label>
                    <input
                      type="text"
                      value={workingCard.weddingDate}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          weddingDate: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Celebration Time / Muhurat
                    </label>
                    <input
                      type="text"
                      value={workingCard.weddingTime}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          weddingTime: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Celebration Venue
                    </label>
                    <input
                      type="text"
                      value={workingCard.weddingVenue}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          weddingVenue: e.target.value,
                        }))
                      }
                      placeholder={
                        activeWedding.privacy?.hideVenue
                          ? 'Hidden by privacy setting (enter if desired)'
                          : 'Venue name'
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      City / State (Auto-Deduplicated)
                    </label>
                    <input
                      type="text"
                      value={workingCard.city}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          city: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                {/* Couple Photograph Control — Strictly Couple Photos Only */}
                <div className="pt-2 border-t border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-[#262626]">
                      Circular Couple Photograph (Section B)
                    </label>
                    <input
                      type="checkbox"
                      checked={workingCard.showCouplePhoto}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          showCouplePhoto: e.target.checked,
                        }))
                      }
                      className="accent-[#782F40] cursor-pointer"
                    />
                  </div>
                  <p className="text-[10px] text-[#262626]/65">
                    Only designated couple/wedding portraits are allowed. Wishlist product images are
                    automatically blocked. Disable for a clean typographic layout.
                  </p>

                  {workingCard.showCouplePhoto && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 overflow-x-auto py-1">
                        {availablePhotos.map((photoUrl, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              updateCardWithHistory((prev) => ({
                                ...prev,
                                couplePhotoUrl: photoUrl,
                              }))
                            }
                            className={`w-12 h-12 rounded-full overflow-hidden border-2 shrink-0 cursor-pointer ${
                              workingCard.couplePhotoUrl === photoUrl
                                ? 'border-[#782F40] ring-2 ring-[#B89A5E]'
                                : 'border-transparent opacity-75'
                            }`}
                          >
                            <img
                              src={photoUrl}
                              alt={`Couple portrait ${idx + 1}`}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[11px] font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isUploadingMedia ? 'Uploading...' : 'Upload Portrait (Cloudinary)'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={isUploadingMedia}
                            onChange={(e) => {
                              handleCloudinaryMediaUpload(e.target.files?.[0], 'couplePhotoUrl');
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                        {isChildCelebration && (
                          <span className="text-[10px] text-amber-900 bg-amber-50 border border-amber-200 px-2 py-1 rounded">
                            Child Celebration Reminder: Guest photo uploads remain disabled; only upload portraits with guardian consent.
                          </span>
                        )}
                      </div>
                      <input
                        type="url"
                        value={workingCard.couplePhotoUrl}
                        onChange={(e) => {
                          const url = e.target.value;
                          if (url && !isValidDesignatedCouplePhoto(url, activeWedding)) {
                            onNotify(
                              'Wishlist product images cannot be used as the couple portrait.'
                            );
                            return;
                          }
                          updateCardWithHistory((prev) => ({
                            ...prev,
                            couplePhotoUrl: url,
                          }));
                        }}
                        placeholder="Or paste designated couple portrait HTTPS URL"
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                      />
                    </div>
                  )}

                  {/* Optional Ceremonial Motif Sticker via Cloudinary */}
                  <div className="pt-2 border-t border-[#E4D5C3] space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#262626]">
                      <span>Optional Ceremonial Sticker / Emblem</span>
                      {workingCard.customStickerUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateCardWithHistory((prev) => ({ ...prev, customStickerUrl: '' }))
                          }
                          className="text-red-700 underline text-[10px] cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <label className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[11px] font-semibold text-[#262626] inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#782F40]" />
                      <span>Upload Custom Sticker (JPG/PNG/WebP ≤5MB)</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={isUploadingMedia}
                        onChange={(e) => {
                          handleCloudinaryMediaUpload(e.target.files?.[0], 'customStickerUrl');
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Section 2: Layer Manager, Custom Text Overlays & Footer Branding */}
            {leftSection === 'layers' && (
              <div className="space-y-4">
                <div className="text-xs font-semibold text-[#782F40]">
                  Multi-Layer Card Composition &amp; Custom Text Overlays
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {normalizeCardLayers(workingCard).map((layer, idx, arr) => (
                    <div
                      key={layer.id}
                      className="p-2 rounded-lg border border-[#E4D5C3] bg-[#FAF7F2]/70 flex items-center justify-between gap-2 text-xs"
                    >
                      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={layer.visible}
                          onChange={(e) => {
                            const nextLayers = normalizeCardLayers(workingCard).map((l) =>
                              l.id === layer.id ? { ...l, visible: e.target.checked } : l
                            );
                            updateCardWithHistory((prev) => ({ ...prev, layers: nextLayers }));
                          }}
                          className="accent-[#782F40]"
                        />
                        <span className="truncate font-medium text-[#262626]">
                          {layer.customText ? `Note: "${layer.customText}"` : layer.label}
                        </span>
                      </label>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              layers: reorderCardLayer(normalizeCardLayers(prev), layer.id, 'up'),
                            }))
                          }
                          className="p-1 rounded bg-white border border-[#E4D5C3] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1}
                          onClick={() =>
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              layers: reorderCardLayer(normalizeCardLayers(prev), layer.id, 'down'),
                            }))
                          }
                          className="p-1 rounded bg-white border border-[#E4D5C3] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        {layer.type === 'custom_text' && (
                          <button
                            type="button"
                            onClick={() =>
                              updateCardWithHistory((prev) => ({
                                ...prev,
                                layers: normalizeCardLayers(prev).filter((l) => l.id !== layer.id),
                              }))
                            }
                            className="p-1 rounded bg-red-50 text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2 text-xs">
                  <div className="font-semibold text-[#782F40]">+ Add Custom Overlay Text</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customLayerTextInput}
                      onChange={(e) => setCustomLayerTextInput(e.target.value)}
                      placeholder="e.g. Save The Date · Dress Code: Festive"
                      className="flex-1 px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!customLayerTextInput.trim()) return;
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          layers: addCustomTextLayer(
                            normalizeCardLayers(prev),
                            customLayerTextInput
                          ),
                        }));
                        setCustomLayerTextInput('');
                        onNotify('Added custom text overlay layer.');
                      }}
                      className="px-3 py-1.5 rounded bg-[#782F40] text-white font-semibold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Branding Removal Entitlement Control */}
                <div className="p-3 rounded-xl border border-[#E4D5C3] bg-white space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#262626]">
                      Hide ShagunShri Footer Branding
                    </span>
                    <input
                      type="checkbox"
                      disabled={!entitlements.canRemoveBranding}
                      checked={
                        entitlements.canRemoveBranding &&
                        Boolean(workingCard.hideShagunShriBranding)
                      }
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          hideShagunShriBranding: e.target.checked,
                        }))
                      }
                      className="accent-[#782F40] disabled:opacity-40 cursor-pointer"
                    />
                  </div>
                  <p className="text-[11px] text-[#262626]/70">
                    {entitlements.canRemoveBranding
                      ? 'Your Rajsi / Shahi plan or ₹299 Remove Branding Add-On enables clean unbranded card preview & downloads.'
                      : 'Included free footer stays visible on Shubh–Maharaja plans. Unlocks on Rajsi (₹2,099), Shahi (₹4,299), or via ₹299 Remove Branding Add-On.'}
                  </p>
                </div>
              </div>
            )}

            {/* Section 4: Quick Template Switcher + Website Theme Sync */}
            {leftSection === 'templates' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#782F40]">
                    Switch Template ({enabledTemplates.length} Designs)
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeWedding.id) return;
                      const { theme, config } = buildResolvedWebsiteStudioConfig(
                        activeWedding,
                        managedThemes
                      );
                      updateCardWithHistory((prev) =>
                        syncWebsiteThemeToWeddingCard({
                          card: prev,
                          wedding: activeWedding,
                          themeSpec: theme,
                          themeConfig: config,
                          canRemoveBranding: entitlements.canRemoveBranding,
                        })
                      );
                      syncSingleCardWithWebsiteTheme(workingCard.id);
                      onNotify(
                        `Synced "${workingCard.cardTitle}" palette & typography with your "${theme.name}" Website Theme!`
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3 text-[#E4D5C3]" />
                    <span>Match Website Theme</span>
                  </button>
                </div>

                {workingCard.linkedThemeSyncMeta && (
                  <div className="p-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-[10px] text-[#262626]/75">
                    Synced with Website Theme: <strong>{workingCard.linkedThemeSyncMeta.themeName}</strong>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 max-h-[500px] overflow-y-auto pr-1">
                  {enabledTemplates.map((tpl) => {
                    const active = workingCard.templateId === tpl.id;
                    const access = isCardTemplateUnlocked({
                      template: tpl,
                      entitlements,
                      existingCardTemplateId: workingCard.templateId,
                    });
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleApplyTemplate(tpl.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                            : 'border-[#E4D5C3] hover:border-[#782F40]/50'
                        }`}
                      >
                        <div
                          className="w-10 h-10 rounded-lg border shrink-0 flex items-center justify-center font-serif-luxury font-bold text-xs"
                          style={{
                            backgroundColor: tpl.backgroundColor,
                            color: tpl.primaryTextColor,
                            borderColor: tpl.accentGoldColor,
                          }}
                        >
                          {tpl.name.slice(0, 2)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#262626] truncate flex items-center gap-1.5">
                            <span>{tpl.name}</span>
                            {!access.unlocked && <Lock className="w-3 h-3 text-[#782F40] shrink-0" />}
                          </div>
                          <div className="text-[11px] text-[#9C6A2C] truncate">
                            {tpl.category} · {access.requiredTierLabel}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 5: 8 Invitation Animations & Interactive Video Preview */}
            {leftSection === 'motion' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#782F40]">
                    Invitation Motion Effects (8 Presets)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workingCard.animationConfig?.enabled ?? true}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          animationConfig: {
                            enabled: e.target.checked,
                            effectId: prev.animationConfig?.effectId || 'soft-fade',
                            durationMs: prev.animationConfig?.durationMs || 700,
                            reducedMotionFallback:
                              prev.animationConfig?.reducedMotionFallback ?? true,
                          },
                        }))
                      }
                      className="accent-[#782F40]"
                    />
                    <span>Enable</span>
                  </label>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {INVITATION_ANIMATION_CATALOG.map((anim) => {
                    const animAccess = isInvitationAnimationUnlocked({
                      effectId: anim.id,
                      entitlements,
                    });
                    const active =
                      (workingCard.animationConfig?.effectId || 'soft-fade') === anim.id;
                    return (
                      <button
                        key={anim.id}
                        type="button"
                        onClick={() => {
                          if (!animAccess.unlocked) {
                            onNotify(animAccess.reason || `Unlocks on ${anim.tierLabel}`);
                            return;
                          }
                          updateCardWithHistory((prev) => ({
                            ...prev,
                            animationConfig: {
                              enabled: true,
                              effectId: anim.id,
                              durationMs: prev.animationConfig?.durationMs || 700,
                              reducedMotionFallback:
                                prev.animationConfig?.reducedMotionFallback ?? true,
                            },
                          }));
                        }}
                        className={`w-full p-2.5 rounded-xl border text-left text-xs flex items-start justify-between gap-2 cursor-pointer ${
                          active
                            ? 'border-[#782F40] bg-[#FAF7F2]'
                            : 'border-[#E4D5C3] bg-white hover:border-[#782F40]/40'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-[#262626] flex items-center gap-1.5">
                            <span>{anim.label}</span>
                            {!animAccess.unlocked && <Lock className="w-3 h-3 text-[#782F40]" />}
                          </div>
                          <div className="text-[11px] text-[#262626]/70">{anim.description}</div>
                        </div>
                        <span className="text-[10px] font-semibold text-[#9C6A2C] shrink-0">
                          {anim.tierLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#782F40] flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5" />
                      <span>Interactive Video / Reel Preview</span>
                    </span>
                    <input
                      type="checkbox"
                      disabled={!entitlements.canUseVideoPreview}
                      checked={
                        entitlements.canUseVideoPreview &&
                        Boolean(workingCard.videoPreviewConfig?.enabled)
                      }
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          videoPreviewConfig: {
                            enabled: e.target.checked,
                            sceneDurationSec: prev.videoPreviewConfig?.sceneDurationSec || 4,
                            transitionEffect:
                              prev.videoPreviewConfig?.transitionEffect || 'crossfade',
                            musicTrackId: prev.videoPreviewConfig?.musicTrackId || 'none',
                            loopPreview: true,
                            mp4ExportAvailable: false,
                          },
                        }))
                      }
                      className="accent-[#782F40] cursor-pointer"
                    />
                  </div>
                  <p className="text-[11px] text-[#262626]/75">
                    {entitlements.canUseVideoPreview
                      ? 'Plays a multi-scene animated invitation reel with opt-in Web Audio chime inside Preview.'
                      : 'Interactive multi-scene Video Invitation Preview unlocks on Maharaja (₹1,699)+.'}
                  </p>

                  {entitlements.canUseVideoPreview && workingCard.videoPreviewConfig?.enabled && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold mb-1">
                          Music Track (Opt-In)
                        </label>
                        <select
                          value={workingCard.videoPreviewConfig.musicTrackId}
                          onChange={(e) =>
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              videoPreviewConfig: {
                                ...prev.videoPreviewConfig!,
                                musicTrackId: e.target.value as VideoInvitationPreviewConfig['musicTrackId'],
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded border border-[#E4D5C3] bg-white text-[11px]"
                        >
                          {INVITATION_MUSIC_TRACKS.map((trk) => (
                            <option key={trk.id} value={trk.id}>
                              {trk.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold mb-1">
                          Scene Duration
                        </label>
                        <select
                          value={workingCard.videoPreviewConfig.sceneDurationSec}
                          onChange={(e) =>
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              videoPreviewConfig: {
                                ...prev.videoPreviewConfig!,
                                sceneDurationSec: Number(e.target.value),
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded border border-[#E4D5C3] bg-white text-[11px]"
                        >
                          <option value={3}>3 sec / scene</option>
                          <option value={4}>4 sec / scene</option>
                          <option value={6}>6 sec / scene</option>
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="p-2 rounded bg-white border border-[#E4D5C3] text-[10px] text-[#262626]/75">
                    <strong>Honest Export Status:</strong> {entitlements.videoExportNotice}
                  </div>
                </div>

                <label className="flex items-center justify-between p-2.5 rounded-lg border border-[#E4D5C3] bg-white text-xs cursor-pointer">
                  <span>Force Static Reduced-Motion Preview</span>
                  <input
                    type="checkbox"
                    checked={reducedMotionPreview}
                    onChange={(e) => setReducedMotionPreview(e.target.checked)}
                    className="accent-[#782F40]"
                  />
                </label>
              </div>
            )}

            {/* Section 3: Multiple Wedding Ceremonies & Events */}
            {leftSection === 'events' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#782F40]">
                    Section D: Wedding Ceremonies ({workingCard.events.length})
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workingCard.showEventsSection}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          showEventsSection: e.target.checked,
                        }))
                      }
                      className="accent-[#782F40]"
                    />
                    <span>Show Events</span>
                  </label>
                </div>

                {/* > 3 Events Warning / Multi-Page Recommendation */}
                {workingCard.events.length > 3 && workingCard.cardMode !== 'multi-page' && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-[11px] text-amber-950 space-y-1.5">
                    <div>
                      <strong>4+ Ceremonies Detected:</strong> Single-page cards display up to 3
                      ceremonies for clean mobile readability. Switch to Multi-Page Invitation to
                      showcase all {workingCard.events.length} ceremonies on a dedicated schedule
                      page.
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSetLayoutMode('multi-page')}
                      className="px-2.5 py-1 rounded bg-[#782F40] text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Switch to Multi-Page Invitation
                    </button>
                  </div>
                )}

                {/* Existing Events List with Reorder & Remove */}
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {workingCard.events.map((ev, idx) => (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded-xl border border-[#E4D5C3] bg-[#FAF7F2]/60 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={formatCleanCeremonyTitle(ev.eventName)}
                          onChange={(e) => {
                            const val = formatCleanCeremonyTitle(e.target.value);
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === ev.id ? { ...item, eventName: val } : item
                              ),
                            }));
                          }}
                          className="font-bold text-[#262626] bg-white px-2 py-1 rounded border border-[#E4D5C3] text-xs flex-1"
                        />
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleReorderCeremonyEvent(ev.id, 'up')}
                            className="p-1 rounded bg-white border border-[#E4D5C3] disabled:opacity-40 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === workingCard.events.length - 1}
                            onClick={() => handleReorderCeremonyEvent(ev.id, 'down')}
                            className="p-1 rounded bg-white border border-[#E4D5C3] disabled:opacity-40 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveCeremonyEvent(ev.id)}
                            className="p-1 rounded bg-red-50 text-red-700 cursor-pointer"
                            title="Remove Ceremony"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={ev.date}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === ev.id ? { ...item, date: val } : item
                              ),
                            }));
                          }}
                          placeholder="Date"
                          className="px-2 py-1 rounded border border-[#E4D5C3] bg-white text-[11px]"
                        />
                        <input
                          type="text"
                          value={ev.time}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === ev.id ? { ...item, time: val } : item
                              ),
                            }));
                          }}
                          placeholder="Time"
                          className="px-2 py-1 rounded border border-[#E4D5C3] bg-white text-[11px]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={ev.venue}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === ev.id ? { ...item, venue: val } : item
                              ),
                            }));
                          }}
                          placeholder="Venue"
                          className="px-2 py-1 rounded border border-[#E4D5C3] bg-white text-[11px]"
                        />
                        <input
                          type="text"
                          value={ev.dressCode}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === ev.id ? { ...item, dressCode: val } : item
                              ),
                            }));
                          }}
                          placeholder="Dress Code"
                          className="px-2 py-1 rounded border border-[#E4D5C3] bg-white text-[11px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add New Event Form */}
                <div className="p-3 rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] space-y-2">
                  <div className="text-[11px] font-semibold text-[#782F40]">
                    + Add Ceremony / Event (Clean Titles Without System Labels)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newEventCategory}
                      onChange={(e) => {
                        const cat = e.target.value as WeddingCardEventCategory;
                        setNewEventCategory(cat);
                        if (!newEventName) setNewEventName(cat);
                      }}
                      className="px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-xs"
                    >
                      {WEDDING_CARD_EVENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newEventName}
                      onChange={(e) => setNewEventName(e.target.value)}
                      placeholder="Event Name (e.g. Sangeet Night)"
                      className="px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newEventDate}
                      onChange={(e) => setNewEventDate(e.target.value)}
                      placeholder="Date"
                      className="px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={newEventTime}
                      onChange={(e) => setNewEventTime(e.target.value)}
                      placeholder="Time"
                      className="px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newEventVenue}
                      onChange={(e) => setNewEventVenue(e.target.value)}
                      placeholder="Venue"
                      className="px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={newEventDressCode}
                      onChange={(e) => setNewEventDressCode(e.target.value)}
                      placeholder="Dress Code"
                      className="px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddCeremonyEvent}
                    className="w-full py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                  >
                    + Add Ceremony to Invitation Card
                  </button>
                </div>

                {/* Multi-Page Deck Manager (3 to 8 Pages without duplicating website events) */}
                <div className="p-3 rounded-xl border border-[#E4D5C3] bg-white space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#782F40] inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        Multi-Page Deck ({normalizeCardMultiPages(workingCard, entitlements.maxMultiPageCount).length}/{entitlements.maxMultiPageCount} Pages)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const rebuilt = buildDefaultMultiPagesForCard(
                          workingCard,
                          entitlements.maxMultiPageCount
                        );
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          layoutMode: 'multi-page',
                          cardMode: 'multi-page',
                          formatId: 'multi-page',
                          multiPages: rebuilt,
                        }));
                        setActiveMultiPageIndex(0);
                        onNotify(`Built ${rebuilt.length}-page digital invitation deck from your ceremonies & QR.`);
                      }}
                      className="px-2 py-1 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-[10px] font-semibold text-[#782F40] cursor-pointer"
                    >
                      Rebuild Deck
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {normalizeCardMultiPages(workingCard, entitlements.maxMultiPageCount).map((pg, idx) => (
                      <div
                        key={pg.id}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveMultiPageIndex(idx)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="font-bold text-[#782F40]">P{idx + 1}:</span>{' '}
                          <span className="font-medium text-[#262626] truncate">{pg.title}</span>
                        </button>
                        {pg.kind === 'custom' && (
                          <button
                            type="button"
                            onClick={() =>
                              updateCardWithHistory((prev) => ({
                                ...prev,
                                multiPages: normalizeCardMultiPages(
                                  prev,
                                  entitlements.maxMultiPageCount
                                ).filter((p) => p.id !== pg.id),
                              }))
                            }
                            className="text-red-700 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {normalizeCardMultiPages(workingCard, entitlements.maxMultiPageCount).length <
                    entitlements.maxMultiPageCount && (
                    <div className="space-y-1.5 pt-1 border-t border-[#E4D5C3]">
                      <input
                        type="text"
                        value={newPageTitleInput}
                        onChange={(e) => setNewPageTitleInput(e.target.value)}
                        placeholder="Custom Page Title (e.g. Travel & Stay Guide)"
                        className="w-full px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-[#FAF7F2] text-[11px]"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newPageBodyInput}
                          onChange={(e) => setNewPageBodyInput(e.target.value)}
                          placeholder="Short page note..."
                          className="flex-1 px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-[#FAF7F2] text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newPageTitleInput.trim()) return;
                            const currentPages = normalizeCardMultiPages(
                              workingCard,
                              entitlements.maxMultiPageCount
                            );
                            const nextPg = {
                              id: `page_custom_${Date.now().toString(36)}`,
                              pageNumber: currentPages.length + 1,
                              kind: 'custom' as const,
                              title: sanitizeUserText(newPageTitleInput, 80),
                              bodyText: sanitizeUserText(newPageBodyInput, 260),
                              showQrCode: false,
                            };
                            updateCardWithHistory((prev) => ({
                              ...prev,
                              layoutMode: 'multi-page',
                              cardMode: 'multi-page',
                              formatId: 'multi-page',
                              multiPages: [...currentPages, nextPg],
                            }));
                            setNewPageTitleInput('');
                            setNewPageBodyInput('');
                            setActiveMultiPageIndex(currentPages.length);
                          }}
                          className="px-2.5 py-1.5 rounded bg-[#782F40] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          + Page
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Section 6: QR Target Security, Colours, Fonts, Borders & Version History */}
            {leftSection === 'styling' && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2 text-xs">
                  <div className="font-bold text-[#782F40] flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5" />
                    <span>QR Code Destination (Zero Payment / Zero UPI)</span>
                  </div>
                  <select
                    value={workingCard.qrTargetMode || 'website'}
                    onChange={(e) => {
                      const nextMode = e.target.value as InvitationQrTargetMode;
                      if (nextMode === 'venue_map' && activeWedding.privacy?.hideVenue) {
                        onNotify(
                          'Venue Map QR is disabled while "Hide Venue Publicly" is enabled in your privacy settings.'
                        );
                        return;
                      }
                      updateCardWithHistory((prev) => ({ ...prev, qrTargetMode: nextMode }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-xs"
                  >
                    <option value="website">Celebration Website (/{routePrefix}/{activeWedding.slug})</option>
                    <option value="guest_rsvp">Personalised Guest RSVP Token (when guest selected)</option>
                    <option value="venue_map">Venue Map Directions (Respects Hide-Venue Privacy)</option>
                  </select>
                  {workingCard.qrTargetMode === 'venue_map' && (
                    <input
                      type="url"
                      value={workingCard.venueMapUrl || ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const check = raw ? validateInvitationQrPayload(raw) : { safe: true };
                        if (!check.safe) {
                          onNotify(check.reason || 'Blocked unsafe QR link.');
                          return;
                        }
                        updateCardWithHistory((prev) => ({ ...prev, venueMapUrl: raw }));
                      }}
                      placeholder="https://maps.google.com/?q=..."
                      className="w-full px-2.5 py-1.5 rounded border border-[#E4D5C3] bg-white text-[11px]"
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#782F40]">
                    Colours, Mobile Typography Scale &amp; Ornaments
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeWedding.id) return;
                      const { theme, config } = buildResolvedWebsiteStudioConfig(
                        activeWedding,
                        managedThemes
                      );
                      updateCardWithHistory((prev) =>
                        syncWebsiteThemeToWeddingCard({
                          card: prev,
                          wedding: activeWedding,
                          themeSpec: theme,
                          themeConfig: config,
                          canRemoveBranding: entitlements.canRemoveBranding,
                        })
                      );
                      syncWebsiteThemeToCoupleCards(activeWedding.id, workingCard.id);
                      onNotify(
                        `Matched "${workingCard.cardTitle}" colours & fonts to your active "${theme.name}" Website Theme!`
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3 text-[#E4D5C3]" />
                    <span>Match Active Website Theme</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Background Colour
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={workingCard.backgroundColor}
                        onChange={(e) =>
                          updateCardWithHistory((prev) => ({
                            ...prev,
                            backgroundColor: e.target.value,
                          }))
                        }
                        className="w-8 h-8 rounded border border-[#E4D5C3] cursor-pointer"
                      />
                      <span className="font-mono text-xs">{workingCard.backgroundColor}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Primary Font Colour
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={workingCard.primaryTextColor}
                        onChange={(e) =>
                          updateCardWithHistory((prev) => ({
                            ...prev,
                            primaryTextColor: e.target.value,
                          }))
                        }
                        className="w-8 h-8 rounded border border-[#E4D5C3] cursor-pointer"
                      />
                      <span className="font-mono text-xs">{workingCard.primaryTextColor}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Secondary Font Colour
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={workingCard.secondaryTextColor}
                        onChange={(e) =>
                          updateCardWithHistory((prev) => ({
                            ...prev,
                            secondaryTextColor: e.target.value,
                          }))
                        }
                        className="w-8 h-8 rounded border border-[#E4D5C3] cursor-pointer"
                      />
                      <span className="font-mono text-xs">{workingCard.secondaryTextColor}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Gold Accent &amp; Border
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={workingCard.accentGoldColor}
                        onChange={(e) =>
                          updateCardWithHistory((prev) => ({
                            ...prev,
                            accentGoldColor: e.target.value,
                          }))
                        }
                        className="w-8 h-8 rounded border border-[#E4D5C3] cursor-pointer"
                      />
                      <span className="font-mono text-xs">{workingCard.accentGoldColor}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    Font Style (Cormorant Garamond, Poppins &amp; Noto Serif Devanagari)
                  </label>
                  <select
                    value={workingCard.fontStyle}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        fontStyle: e.target.value as CardFontStyleId,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                  >
                    <option value="cormorant-serif">Cormorant Garamond + Poppins (Recommended)</option>
                    <option value="classic-imperial">Classic Imperial Heritage Serif</option>
                    <option value="devanagari-classic">Noto Serif Devanagari &amp; Cormorant Bilingual</option>
                    <option value="modern-editorial">Poppins &amp; Plus Jakarta Modern Sans</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Mobile Font Size Scale
                    </label>
                    <select
                      value={workingCard.fontSizeScale}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          fontSizeScale: e.target.value as 'small' | 'medium' | 'large',
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                    >
                      <option value="small">Compact (Small)</option>
                      <option value="medium">Balanced 1080×1920 (Medium)</option>
                      <option value="large">Large Mobile Readability (Large)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Section Alignment
                    </label>
                    <select
                      value={workingCard.sectionAlignment}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          sectionAlignment: e.target.value as 'center' | 'left',
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                    >
                      <option value="center">Centered Royal Alignment</option>
                      <option value="left">Left Editorial Alignment</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Border Frame Style
                    </label>
                    <select
                      value={workingCard.borderStyle}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          borderStyle: e.target.value as CardBorderStyleId,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                    >
                      <option value="mughlai-arch">Mughlai Royal Arch</option>
                      <option value="double-hairline">Double Gold Hairline</option>
                      <option value="floral-corner">Floral Medallion Corners</option>
                      <option value="mandala-corner">Celestial Mandala Frame</option>
                      <option value="palace-pillars">Rajasthani Palace Pillars</option>
                      <option value="traditional-festive">Traditional Festive Toran</option>
                      <option value="champagne-bevel">Champagne Art-Deco Bevel</option>
                      <option value="scalloped-pastel">Scalloped Pastel Frame</option>
                      <option value="minimal-inset">Modern Minimal Inset</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Ornament Motif
                    </label>
                    <select
                      value={workingCard.ornamentStyle}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          ornamentStyle: e.target.value as CardOrnamentStyleId,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                    >
                      <option value="royal-kalash">Auspicious Lotus &amp; Kalash</option>
                      <option value="palace-jharokha">Palace Jharokha Domes</option>
                      <option value="celestial-mandala">Celestial Gold Mandala</option>
                      <option value="floral-garland">Rose &amp; Jasmine Garland</option>
                      <option value="botanical-vine">Botanical Sage Vine</option>
                      <option value="festive-toran">Festive Marigold Toran</option>
                      <option value="clean-hairline">Minimal Diamond Hairline</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-medium text-[#262626]">
                    Show Floral &amp; Cultural Illustrations
                  </span>
                  <input
                    type="checkbox"
                    checked={workingCard.showFloralIllustrations}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        showFloralIllustrations: e.target.checked,
                      }))
                    }
                    className="accent-[#782F40] cursor-pointer"
                  />
                </div>

                {/* Version History Snapshots & Restore */}
                <div className="pt-3 border-t border-[#E4D5C3] space-y-2 text-xs">
                  <div className="font-bold text-[#782F40] flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" />
                    <span>Saved Version Snapshots ({(workingCard.savedVersions || []).length})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={versionLabelInput}
                      onChange={(e) => setVersionLabelInput(e.target.value)}
                      placeholder="Snapshot label (optional)"
                      className="flex-1 px-2.5 py-1.5 rounded border border-[#E4D5C3] text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const snap = createCardVersionSnapshot(workingCard, versionLabelInput);
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          savedVersions: [...(prev.savedVersions || []).slice(-9), snap],
                        }));
                        setVersionLabelInput('');
                        onNotify(`Saved local version snapshot "${snap.label}".`);
                      }}
                      className="px-2.5 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] font-semibold text-[#782F40] cursor-pointer"
                    >
                      Save Snapshot
                    </button>
                  </div>
                  {(workingCard.savedVersions || []).length > 0 && (
                    <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                      {[...(workingCard.savedVersions || [])].reverse().map((snap) => (
                        <div
                          key={snap.snapshotId}
                          className="p-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#262626] truncate">{snap.label}</div>
                            <div className="text-[10px] text-[#6E6366]">{snap.templateId}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const restored = restoreCardFromSnapshot(workingCard, snap.snapshotId);
                              if (restored) {
                                updateCardWithHistory(() => restored);
                                onNotify(`Restored card styling to snapshot "${snap.label}".`);
                              }
                            }}
                            className="px-2 py-1 rounded bg-white border border-[#E4D5C3] font-semibold text-[#782F40] cursor-pointer shrink-0"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* CENTRE PANEL (5 Cols): Live Wedding Card Preview + Mobile Width Simulator & Zoom Toolbar */}
          <div className="xl:col-span-5 space-y-4">
            {/* Top Preview Toolbar */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={historyStack.length === 0}
                    onClick={handleUndo}
                    className="p-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    title="Undo"
                  >
                    <Undo2 className="w-3.5 h-3.5 text-[#262626]" />
                  </button>
                  <button
                    type="button"
                    disabled={redoStack.length === 0}
                    onClick={handleRedo}
                    className="p-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    title="Redo"
                  >
                    <Redo2 className="w-3.5 h-3.5 text-[#262626]" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetToTemplateDefaults}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[11px] font-semibold text-[#262626] inline-flex items-center gap-1 cursor-pointer"
                    title="Reset to original template"
                  >
                    <RotateCcw className="w-3 h-3 text-[#782F40]" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      previewDevice === 'mobile'
                        ? 'bg-[#782F40] text-white'
                        : 'bg-[#FAF7F2] text-[#262626]'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>Phone</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      previewDevice === 'desktop'
                        ? 'bg-[#782F40] text-white'
                        : 'bg-[#FAF7F2] text-[#262626]'
                    }`}
                  >
                    <Monitor className="w-3 h-3" />
                    <span>Full</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullscreenOpen(true)}
                    className="p-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#782F40] cursor-pointer"
                    title="Fullscreen Preview"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Mobile Screen Width Simulator (360px, 390px, 430px) & Zoom Scale Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4D5C3] text-[11px]">
                {previewDevice === 'mobile' ? (
                  <div className="flex items-center gap-1">
                    <span className="text-[#9C6A2C] font-semibold mr-1">Screen:</span>
                    {([360, 390, 430] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setMobileScreenWidth(w)}
                        className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                          mobileScreenWidth === w
                            ? 'bg-[#782F40] text-white'
                            : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3]'
                        }`}
                      >
                        {w}px
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-[#9C6A2C] font-semibold">Full Canvas View</div>
                )}

                <div className="flex items-center gap-1">
                  <ZoomOut className="w-3.5 h-3.5 text-[#9C6A2C]" />
                  {([75, 100, 125] as const).map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setPreviewZoomPercent(z)}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        previewZoomPercent === z
                          ? 'bg-[#782F40] text-white'
                          : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3]'
                      }`}
                    >
                      {z}%
                    </button>
                  ))}
                  <ZoomIn className="w-3.5 h-3.5 text-[#9C6A2C]" />
                </div>
              </div>
            </div>

            {/* Live Card Viewport */}
            <div className="overflow-x-auto py-1">
              <div
                className={`mx-auto transition-all origin-top ${
                  previewDevice === 'mobile'
                    ? 'p-2.5 rounded-[36px] bg-[#262626] shadow-xl border-4 border-[#B89A5E]/45'
                    : 'w-full'
                }`}
                style={{
                  maxWidth:
                    previewDevice === 'mobile'
                      ? `${Math.round((mobileScreenWidth * previewZoomPercent) / 100)}px`
                      : undefined,
                }}
              >
                <WeddingCardCanvasPreview
                  card={workingCard}
                  customTemplates={cardTemplates}
                  activePageIndex={activeMultiPageIndex}
                  onPageChange={setActiveMultiPageIndex}
                  allowBrandingRemoval={effectiveAllowBrandingRemoval}
                  disableAnimations={reducedMotionPreview}
                  videoPreviewActive={Boolean(workingCard.videoPreviewConfig?.enabled) && !reducedMotionPreview}
                  maxMultiPages={entitlements.maxMultiPageCount}
                  hideVenuePrivacy={Boolean(activeWedding.privacy?.hideVenue)}
                  onVisitWeddingWebsite={onOpenPublicWeddingWebsite}
                />
              </div>
            </div>
          </div>

          {/* RIGHT PANEL (3 Cols): Polite Shagun Request, QR Code & URL, Formats & Export */}
          <div className="xl:col-span-3 space-y-5">
            {/* 1. Polite Shagun Request Section ("Your Blessings, Our Dreams") */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#782F40]">
                  <HeartHandshake className="w-4 h-4 text-[#9C6A2C]" />
                  <span>Section E: Your Blessings, Our Dreams</span>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={workingCard.shagunSectionEnabled}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        shagunSectionEnabled: e.target.checked,
                      }))
                    }
                    className="accent-[#782F40]"
                  />
                  <span>Enable</span>
                </label>
              </div>

              {workingCard.shagunSectionEnabled && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Polite Shagun Message Preset (Option 2 Default)
                    </label>
                    <select
                      value={workingCard.selectedShagunOptionId}
                      onChange={(e) => handleSelectShagunOption(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                    >
                      {managedShagunMessages.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Customise Polite Shagun Wording (English or Hindi)
                    </label>
                    <textarea
                      rows={3}
                      value={workingCard.shagunRequestMessage}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          shagunRequestMessage: e.target.value,
                        }))
                      }
                      placeholder="Write a warm, respectful blessing & shagun message..."
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 2. Personalised Website URL & Scannable QR Code Settings */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#782F40]">
                <QrCode className="w-4 h-4 text-[#9C6A2C]" />
                <span>Website URL Pill &amp; High-Contrast QR Code</span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
                <div className="text-[10px] font-semibold text-[#9C6A2C]">
                  Displayed on Card (Strips https:// for Compact Pill)
                </div>
                <div className="font-mono text-[11px] font-bold text-[#782F40] break-all">
                  {cleanDisplayUrl}
                </div>
                <div className="text-[10px] text-[#262626]/65 break-all">
                  Full Destination: {workingCard.personalisedWebsiteUrl}
                </div>
              </div>

              {/* Temporary Development URL Warning */}
              {isDevPreviewUrl && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 leading-relaxed">
                  <strong>Preview Environment Domain Detected:</strong> We stripped{' '}
                  <code>https://</code> so the URL fits cleanly inside the gold pill container. When
                  deployed on your custom production domain (e.g.{' '}
                  <code>shagunshri.in/w/{activeWedding.slug}</code>), cards automatically display the
                  short domain.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={workingCard.showQrCode}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        showQrCode: e.target.checked,
                      }))
                    }
                    className="accent-[#782F40]"
                  />
                  <span>Show QR Code</span>
                </label>

                <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={workingCard.showWebsiteUrl}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        showWebsiteUrl: e.target.checked,
                      }))
                    }
                    className="accent-[#782F40]"
                  />
                  <span>Show Website URL</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    QR Code Size (220–280px)
                  </label>
                  <select
                    value={workingCard.qrCodeSize}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        qrCodeSize: e.target.value as 'small' | 'medium' | 'large',
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                  >
                    <option value="small">Compact (220px)</option>
                    <option value="medium">Standard (250px)</option>
                    <option value="large">Large Mobile (280px)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    QR Position
                  </label>
                  <select
                    value={workingCard.qrCodePosition}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        qrCodePosition: e.target.value as 'center' | 'left' | 'right',
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                  >
                    <option value="center">Center</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                  QR Code Caption Preset
                </label>
                <select
                  value={
                    managedQrCaptions.includes(workingCard.qrCodeCaption)
                      ? workingCard.qrCodeCaption
                      : '__custom__'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') {
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        qrCodeCaption: e.target.value,
                      }));
                    }
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] text-xs bg-white mb-1.5"
                >
                  {managedQrCaptions.map((cap) => (
                    <option key={cap} value={cap}>
                      {cap}
                    </option>
                  ))}
                  <option value="__custom__">Custom Caption...</option>
                </select>
                <input
                  type="text"
                  value={workingCard.qrCodeCaption}
                  onChange={(e) =>
                    updateCardWithHistory((prev) => ({
                      ...prev,
                      qrCodeCaption: e.target.value,
                    }))
                  }
                  placeholder="Scan or visit our wedding website"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                />
              </div>
            </div>

            {/* 3. Card Format & Quick Export Panel */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-3">
              <div className="text-xs font-bold text-[#782F40]">
                Card Dimensions &amp; WhatsApp Export
              </div>
              <select
                value={workingCard.formatId}
                onChange={(e) => {
                  const fmt = e.target.value as WeddingCardFormatId;
                  updateCardWithHistory((prev) => ({
                    ...prev,
                    formatId: fmt,
                    cardMode: fmt === 'multi-page' ? 'multi-page' : 'single-page',
                    layoutMode:
                      fmt === 'multi-page'
                        ? 'multi-page'
                        : prev.layoutMode === 'multi-page'
                        ? 'detailed'
                        : prev.layoutMode,
                  }));
                }}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E4D5C3] text-xs bg-white"
              >
                {WEDDING_CARD_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} — {f.dimensionsLabel}
                  </option>
                ))}
              </select>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportWhatsAppJpg}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#E4D5C3]" />
                  <span>Download for WhatsApp — 1080 × 1920 JPG</span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportPdf}
                  className="w-full py-2 px-4 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <FileText className="w-3.5 h-3.5 text-[#E4D5C3]" />
                  <span>Download Clickable PDF</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleExportImage('png')}
                    className="py-2 px-3 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 text-[#782F40]" />
                    <span>Download HD PNG</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleExportPrintableFormat('printable-a4')}
                    className="py-2 px-3 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#782F40]" />
                    <span>Printable PDF</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleShareViaWhatsApp}
                  className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Share on WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyWeddingWebsiteLink}
                  className="w-full py-2 px-4 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>Copy Website Link</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: PREVIEW CARD (Dedicated Mobile 360/390/430, Desktop & Fullscreen Preview)
      ===================================================================== */}
      {studioTab === 'preview' && (
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#782F40]">
                Interactive Mobile &amp; WhatsApp Invitation Preview · {workingCard.cardTitle}
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
                Preview Digital Wedding Card
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {([360, 390, 430] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    setPreviewDevice('mobile');
                    setMobileScreenWidth(w);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    previewDevice === 'mobile' && mobileScreenWidth === w
                      ? 'bg-[#782F40] text-white'
                      : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile {w}px</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  previewDevice === 'desktop'
                    ? 'bg-[#782F40] text-white'
                    : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop Frame</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreenOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-[#262626] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fullscreen</span>
              </button>
            </div>
          </div>

          <div
            className={`mx-auto ${
              previewDevice === 'mobile'
                ? 'p-3.5 rounded-[40px] bg-[#262626] shadow-2xl border-4 border-[#B89A5E]/40'
                : 'max-w-lg'
            }`}
            style={{
              maxWidth: previewDevice === 'mobile' ? `${mobileScreenWidth}px` : undefined,
            }}
          >
            <WeddingCardCanvasPreview
              card={workingCard}
              customTemplates={cardTemplates}
              activePageIndex={activeMultiPageIndex}
              onPageChange={setActiveMultiPageIndex}
              isInteractiveWebCard={true}
              allowBrandingRemoval={effectiveAllowBrandingRemoval}
              disableAnimations={reducedMotionPreview}
              videoPreviewActive={Boolean(workingCard.videoPreviewConfig?.enabled) && !reducedMotionPreview}
              maxMultiPages={entitlements.maxMultiPageCount}
              hideVenuePrivacy={Boolean(activeWedding.privacy?.hideVenue)}
              onVisitWeddingWebsite={onOpenPublicWeddingWebsite}
            />
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 6: DOWNLOAD AND SHARE (WhatsApp 1080×1920 JPG, HD PNG, Clickable PDF, Print, WhatsApp & Copy Link)
      ===================================================================== */}
      {studioTab === 'download-share' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Download Formats Card */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-5">
              <div>
                <div className="text-xs font-semibold text-[#782F40]">
                  Client-Side High-Resolution Export Engine (Zero Firestore Binary Storage)
                </div>
                <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
                  Download &amp; Share Your Wedding Card
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Download for WhatsApp — 1080 × 1920 JPG */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border-2 border-[#782F40] flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#782F40] flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4" />
                      <span>Download for WhatsApp — 1080 × 1920 JPG</span>
                    </div>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">
                      Full-screen 9:16 mobile vertical format with large readable text, pure
                      black-on-white scannable QR code, and gold rounded{' '}
                      <code className="text-[#782F40] font-semibold">{cleanDisplayUrl}</code> pill.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={handleExportWhatsAppJpg}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Download for WhatsApp — 1080 × 1920 JPG
                  </button>
                </div>

                {/* 2. Download Clickable PDF */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#782F40] flex items-center gap-1.5">
                      <FileText className="w-4 h-4" />
                      <span>Download Clickable PDF</span>
                    </div>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">
                      Includes an embedded clickable PDF hyperlink on{' '}
                      <code className="text-[#782F40] font-semibold">{cleanDisplayUrl}</code> that
                      opens your live wedding website directly, plus a scannable QR code.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={handleExportPdf}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Download Clickable PDF (.pdf)
                  </button>
                </div>

                {/* 3. Download HD PNG & Format-Specific JPG */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#262626] flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#782F40]" />
                      <span>Download HD PNG &amp; Custom Format JPG</span>
                    </div>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">
                      Lossless high-definition PNG or JPG in your currently selected aspect ratio (
                      <code>{workingCard.formatId}</code>).
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleExportImage('png')}
                      className="py-2.5 px-3 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Download HD PNG
                    </button>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleExportImage('jpg')}
                      className="py-2.5 px-3 rounded-lg bg-white hover:bg-[#E4D5C3]/35 border border-[#E4D5C3] text-[#262626] text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Download JPG
                    </button>
                  </div>
                </div>

                {/* 4. Printable A5 & A4 PDF */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#262626] flex items-center gap-1.5">
                      <Printer className="w-4 h-4 text-[#782F40]" />
                      <span>Download Printable PDF (A5 &amp; A4)</span>
                    </div>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">
                      300-DPI print-ready PDF with high-contrast QR quiet zone and clickable link.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleExportPrintableFormat('printable-a5')}
                      className="py-2.5 px-3 rounded-lg bg-white hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
                    >
                      Printable A5 PDF
                    </button>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleExportPrintableFormat('printable-a4')}
                      className="py-2.5 px-3 rounded-lg bg-white hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
                    >
                      Printable A4 PDF
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Personalise Card for Guest & WhatsApp Sharing with Unique RSVP Link */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-emerald-800">
                    WhatsApp Invitation Companion Message &amp; Personalised Guest RSVP Link
                  </div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Share on WhatsApp with Clickable Website &amp; RSVP Link
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPersonalisedGuestId('');
                    updateCardWithHistory((prev) => ({
                      ...prev,
                      whatsAppMessage: buildDefaultWhatsAppShareMessage(
                        prev.coupleNamesDisplay,
                        prev.personalisedWebsiteUrl
                      ),
                    }));
                  }}
                  className="text-xs font-semibold text-[#782F40] underline cursor-pointer"
                >
                  Reset Default Message
                </button>
              </div>

              {/* Phase 3 Guest Personalisation Selector */}
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#782F40] inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Personalise Invite for Specific Guest &amp; Unique RSVP Link</span>
                  </span>
                  <span className="text-[11px] text-[#262626]/65">
                    Manual share only (no automated WhatsApp delivery status)
                  </span>
                </div>
                {activeMembership.tierOrder < (upgradePolicy.personalisedCardInviteMinTier ?? 1) ? (
                  <p className="text-[11px] text-amber-900">
                    Guest-personalised card messages unlock on Samriddhi (₹399) and higher memberships.
                    You can still share your celebration URL and copy individual RSVP links from the Guest List tab.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedPersonalisedGuestId}
                      onChange={(e) => {
                        const gid = e.target.value;
                        setSelectedPersonalisedGuestId(gid);
                        const found = (activeWedding.managedGuests || []).find((g) => g.id === gid);
                        if (!found) return;
                        const norm = normalizeGuestRecord(found);
                        const rsvpLink = norm.rsvpToken
                          ? buildGuestSpecificRsvpUrl(norm.rsvpToken)
                          : workingCard.personalisedWebsiteUrl;
                        const ceremoniesLabel = (norm.assignedEvents || ['Main Celebration']).join(', ');
                        const seats = getGuestInvitedAttendees(norm);
                        const personalisedText = `Namaste ${
                          norm.name || norm.fullName
                        }!\n\nYou are warmly invited (${seats} ${
                          seats === 1 ? 'seat' : 'seats'
                        }) to ${workingCard.coupleNamesDisplay}'s celebration (${ceremoniesLabel}).\n\nConfirm your private RSVP:\n${rsvpLink}\n\nExplore Celebration Website & Wishlist:\n${
                          workingCard.personalisedWebsiteUrl
                        }`;
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          whatsAppMessage: personalisedText,
                        }));
                        onNotify(
                          `Personalised invitation message & unique RSVP link loaded for ${
                            norm.name || norm.fullName
                          }.`
                        );
                      }}
                      className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    >
                      <option value="">-- Select Guest from Celebration List (Optional) --</option>
                      {(activeWedding.managedGuests || []).map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name || g.fullName} ({getGuestInvitedAttendees(g)} seats ·{' '}
                          {(g.assignedEvents || ['Main Celebration']).join(', ')})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <textarea
                rows={7}
                value={workingCard.whatsAppMessage}
                onChange={(e) =>
                  updateCardWithHistory((prev) => ({
                    ...prev,
                    whatsAppMessage: e.target.value,
                  }))
                }
                className="w-full p-3.5 rounded-xl border border-[#E4D5C3] text-xs leading-relaxed bg-[#FAF7F2]"
              />

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleShareViaWhatsApp}
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Share on WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyWeddingWebsiteLink}
                  className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>Copy Website Link</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      navigator.clipboard.writeText(workingCard.whatsAppMessage);
                      onNotify('Copied WhatsApp invitation message with clickable website URL!');
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>Copy WhatsApp Text</span>
                </button>
              </div>
            </div>

            {/* 3. Web-Based Digital Wedding Invitation Link (/card/:cardSlug) */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
              <div>
                <div className="text-xs font-semibold text-[#782F40]">
                  Interactive Web-Based Wedding Invitation
                </div>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  Share Web-Based Digital Invitation Link
                </h3>
                <p className="text-xs text-[#262626]/75 mt-1">
                  Guests opening your web-based invitation see your full wedding card online with a
                  clickable link and an <strong>&ldquo;Explore Our Wedding Wishlist&rdquo;</strong>{' '}
                  button that opens <code>{workingCard.personalisedWebsiteUrl}</code>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="font-mono text-xs font-bold text-[#782F40] break-all">
                  {fullWebInvitationUrl}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyWebInvitationLink}
                    className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#782F40]" />
                    <span>Copy Web Card Link</span>
                  </button>
                  {onOpenWebInvitationCard && (
                    <button
                      type="button"
                      onClick={() => {
                        handleSaveCard(false);
                        onOpenWebInvitationCard(workingCard.cardSlug);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Open Web Card</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Live Preview of Card Being Downloaded/Shared */}
          <div className="lg:col-span-5">
            <WeddingCardCanvasPreview
              card={workingCard}
              customTemplates={cardTemplates}
              activePageIndex={activeMultiPageIndex}
              onPageChange={setActiveMultiPageIndex}
              isInteractiveWebCard={true}
              allowBrandingRemoval={effectiveAllowBrandingRemoval}
              disableAnimations={reducedMotionPreview}
              videoPreviewActive={Boolean(workingCard.videoPreviewConfig?.enabled) && !reducedMotionPreview}
              maxMultiPages={entitlements.maxMultiPageCount}
              hideVenuePrivacy={Boolean(activeWedding.privacy?.hideVenue)}
              onVisitWeddingWebsite={onOpenPublicWeddingWebsite}
            />
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 7: BULK GUEST PERSONALISATION & HONEST INVITATION TRACKING
      ===================================================================== */}
      {studioTab === 'bulk-invites' && (() => {
        const guestsList = activeWedding.managedGuests || [];
        const batch = generateGuestPersonalisedCardsBatch({
          baseCard: workingCard,
          guests: guestsList,
          groups: guestGroups,
          selectedGroupId: bulkGroupFilter,
          maxBatchSize: Math.max(10, entitlements.maxBulkPersonalisationBatchSize || 10),
          hideVenuePrivacy: Boolean(activeWedding.privacy?.hideVenue),
        });
        const previewItem =
          batch.items.find((i) => i.guestId === bulkPreviewGuestId) || batch.items[0] || null;

        return (
          <div className="space-y-6">
            {/* Honest Tracking Metrics Banner */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#782F40]">
                    Invitation Metrics &amp; Manual Distribution Summary
                  </div>
                  <h2 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Invitation Tracking &amp; Personalised Guest Invites
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-950">
                  WhatsApp Delivery Receipts Not Tracked
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                {[
                  { label: 'Total Saved Cards', val: honestMetrics.totalSavedCardsCount },
                  { label: 'Published', val: honestMetrics.publishedCardsCount },
                  { label: 'Session Downloads', val: honestMetrics.sessionDownloadsCount },
                  { label: 'Public Link Views', val: honestMetrics.publicLinkViewsCount },
                  { label: 'Manual WA Shares', val: honestMetrics.manualWhatsAppSharesMarkedCount },
                  { label: 'RSVPs Confirmed', val: honestMetrics.rsvpConfirmedCount },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]"
                  >
                    <div className="text-[11px] text-[#6E6366]">{m.label}</div>
                    <div className="font-serif-luxury text-2xl font-bold text-[#782F40] tabular-nums mt-0.5">
                      {m.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/80">
                {honestMetrics.trackingAccuracyNotice}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif-luxury text-xl font-bold text-[#262626]">
                      Per-Guest Personalised Invitations ({batch.items.length})
                    </h3>
                    <p className="text-[11px] text-[#6E6366]">{batch.privacyNote}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={bulkGroupFilter}
                      onChange={(e) => setBulkGroupFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-[#FAF7F2] text-xs"
                    >
                      <option value="all">All Guest Groups</option>
                      {guestGroups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={
                        isExporting ||
                        batch.items.length === 0 ||
                        !entitlements.canUseBulkGuestPersonalisation
                      }
                      onClick={async () => {
                        setIsExporting(true);
                        try {
                          await exportBatchGuestPersonalisedPdf(batch.items, cardTemplates, {
                            allowBrandingRemoval: effectiveAllowBrandingRemoval,
                            filenameSlug: activeWedding.slug,
                          });
                          onNotify(
                            `Exported ${batch.items.length}-page personalised guest PDF pack (each page carries that guest's own RSVP QR)!`
                          );
                        } finally {
                          setIsExporting(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Batch PDF ({batch.items.length})</span>
                    </button>
                  </div>
                </div>

                {!entitlements.canUseBulkGuestPersonalisation && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    Batch personalised PDF packs unlock on Saubhagya (₹649) and higher memberships.
                    You can still preview and manually copy individual guest RSVP messages below.
                  </div>
                )}

                <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                  {batch.items.map((item) => (
                    <div
                      key={item.guestId}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                        previewItem?.guestId === item.guestId
                          ? 'border-[#782F40] bg-[#FAF7F2]'
                          : 'border-[#E4D5C3] bg-white'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-[#262626] flex items-center gap-2">
                          <span>{item.guestName}</span>
                          {item.groupName && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E4D5C3] text-[#9C6A2C]">
                              {item.groupName}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6E6366]">
                          {item.invitedSeats} seats · Ceremonies: {item.assignedCeremonies.join(', ')}
                        </div>
                        <div className="font-mono text-[10px] text-[#782F40] truncate">
                          RSVP: {item.rsvpLink}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setBulkPreviewGuestId(item.guestId)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-semibold text-[#262626] cursor-pointer"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                              navigator.clipboard.writeText(item.whatsAppMessage);
                              onNotify(`Copied personalised invite for ${item.guestName}.`);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] font-semibold text-[#782F40] cursor-pointer"
                        >
                          Copy
                        </button>
                        <button
                          type="button"
                          disabled={isWebsitePrivateOrUnpublished}
                          onClick={() => {
                            if (activeWedding.id) {
                              markGuestInvitationSharedManual(activeWedding.id, item.guestId);
                            }
                            window.open(item.manualWhatsAppUrl, '_blank', 'noopener,noreferrer');
                            onNotify(`Opened manual WhatsApp share for ${item.guestName}.`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer disabled:opacity-50"
                        >
                          WhatsApp
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5">
                {previewItem ? (
                  <WeddingCardCanvasPreview
                    card={previewItem.personalisedCard}
                    customTemplates={cardTemplates}
                    allowBrandingRemoval={effectiveAllowBrandingRemoval}
                    disableAnimations={true}
                    hideVenuePrivacy={Boolean(activeWedding.privacy?.hideVenue)}
                    guestForQr={
                      guestsList.find((g) => g.id === previewItem.guestId) || null
                    }
                    onVisitWeddingWebsite={onOpenPublicWeddingWebsite}
                  />
                ) : (
                  <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 text-center text-xs text-[#6E6366]">
                    Add guests in Guest Management to generate personalised invitations.
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          TAB 8: SMART BAHI-KHATA THANK-YOU CARD STUDIO (ZERO MONETARY LEAKS)
      ===================================================================== */}
      {studioTab === 'thank-you' && (() => {
        const contributions = activeWedding.contributions || [];
        const guests = activeWedding.managedGuests || [];
        const selectedContribution =
          contributions.find((c) => c.id === selectedContributionId) || null;
        const selectedGuest =
          guests.find((g) => g.id === selectedThankYouGuestId) || null;

        const draftResult = buildThankYouCardDraftFromContribution({
          baseCard: workingCard,
          wedding: activeWedding,
          contribution: selectedContribution,
          guest: selectedContribution ? null : selectedGuest,
          language: thankYouLanguage,
        });

        const finalCard: SavedWeddingCard = thankYouCustomNote.trim()
          ? {
              ...draftResult.thankYouCard,
              invitationWording: thankYouCustomNote,
              whatsAppMessage: thankYouCustomNote,
            }
          : draftResult.thankYouCard;
        const privacyAudit = validateThankYouCardPrivacy(finalCard);

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-5">
              <div>
                <div className="text-xs font-semibold text-[#782F40]">
                  Smart Bahi-Khata Integrated · Strictly Non-Financial Gratitude Cards
                </div>
                <h2 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  Bilingual Thank-You Card Studio
                </h2>
                <p className="text-xs text-[#262626]/75 mt-1">
                  Generate warm thank-you cards for Direct Shagun, Wishlist Gifts, Cash Gifts,
                  Physical Gifts, or Celebration Attendees without ever exposing ₹ amounts or UTRs.
                </p>
              </div>

              {!entitlements.canUseThankYouCardStudio && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                  Thank-You Card Studio downloads unlock on Saubhagya (₹649)+. Preview below with
                  automatic financial privacy redaction.
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#262626] mb-1">
                    Select Smart Bahi-Khata Gift / Shagun Entry
                  </label>
                  <select
                    value={selectedContributionId}
                    onChange={(e) => {
                      setSelectedContributionId(e.target.value);
                      setThankYouCustomNote('');
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] bg-white"
                  >
                    <option value="">-- Send General Attendee Gratitude Card --</option>
                    {contributions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.contributorName} · {c.giftCategory || c.contributionMode || 'shagun'} ({c.goalTitle})
                      </option>
                    ))}
                  </select>
                </div>

                {!selectedContribution && (
                  <div>
                    <label className="block font-semibold text-[#262626] mb-1">
                      Select Guest Attendee
                    </label>
                    <select
                      value={selectedThankYouGuestId}
                      onChange={(e) => {
                        setSelectedThankYouGuestId(e.target.value);
                        setThankYouCustomNote('');
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] bg-white"
                    >
                      {guests.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name || g.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-[#262626] mb-1">
                    Thank-You Language Mode
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['en', 'hi', 'bilingual'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          setThankYouLanguage(lang);
                          setThankYouCustomNote('');
                        }}
                        className={`py-2 rounded-lg font-semibold uppercase cursor-pointer ${
                          thankYouLanguage === lang
                            ? 'bg-[#782F40] text-white'
                            : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3]'
                        }`}
                      >
                        {lang === 'hi' ? 'Hindi (हिंदी)' : lang === 'bilingual' ? 'Bilingual' : 'English'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#262626] mb-1">
                    Thank-You Message (Financial Figures Automatically Stripped)
                  </label>
                  <textarea
                    rows={5}
                    value={thankYouCustomNote || draftResult.thankYouCard.invitationWording}
                    onChange={(e) => setThankYouCustomNote(e.target.value)}
                    className="w-full p-3 rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] text-xs leading-relaxed"
                  />
                </div>

                {!privacyAudit.clean && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-semibold">
                    {privacyAudit.warning}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={
                      isExporting ||
                      !privacyAudit.clean ||
                      !entitlements.canUseThankYouCardStudio
                    }
                    onClick={async () => {
                      setIsExporting(true);
                      try {
                        await exportWeddingCardAsImage(
                          finalCard,
                          'jpg',
                          cardTemplates,
                          0,
                          true,
                          exportOptions
                        );
                        onNotify('Downloaded personalised Thank-You card (1080×1920 JPG).');
                      } finally {
                        setIsExporting(false);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Thank-You JPG</span>
                  </button>

                  <button
                    type="button"
                    disabled={!privacyAudit.clean}
                    onClick={() => {
                      window.open(
                        `https://wa.me/?text=${encodeURIComponent(finalCard.invitationWording)}`,
                        '_blank',
                        'noopener,noreferrer'
                      );
                      onNotify('Opened WhatsApp with heartfelt non-financial Thank-You message.');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Share via WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <WeddingCardCanvasPreview
                card={finalCard}
                customTemplates={cardTemplates}
                allowBrandingRemoval={effectiveAllowBrandingRemoval}
                disableAnimations={true}
                hideVenuePrivacy={Boolean(activeWedding.privacy?.hideVenue)}
                onVisitWeddingWebsite={onOpenPublicWeddingWebsite}
              />
            </div>
          </div>
        );
      })()}

      {/* Sticky Mobile Action Bar for Easy Smartphone Saving, WhatsApp Export & Sharing */}
      <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-white/95 backdrop-blur-md border-t border-[#E4D5C3] px-3 py-2.5 flex items-center justify-between gap-2 shadow-lg">
        <button
          type="button"
          onClick={() => handleSaveCard(false)}
          className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] font-bold text-[#782F40] inline-flex items-center gap-1 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save</span>
        </button>
        <button
          type="button"
          disabled={isExporting}
          onClick={handleExportWhatsAppJpg}
          className="flex-1 py-2 px-3 rounded-lg bg-[#782F40] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          <span>WhatsApp JPG</span>
        </button>
        <button
          type="button"
          onClick={handleShareViaWhatsApp}
          className="px-3 py-2 rounded-lg bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Share</span>
        </button>
      </div>

      {/* Fullscreen Preview Modal */}
      {fullscreenOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-md my-auto space-y-3">
            <div className="flex items-center justify-between bg-white/95 rounded-xl px-4 py-2.5 border border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#782F40]">
                {workingCard.coupleNamesDisplay} — {workingCard.cardTitle} (9:16 Mobile Preview)
              </div>
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="p-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 text-[#262626] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <WeddingCardCanvasPreview
              card={workingCard}
              customTemplates={cardTemplates}
              activePageIndex={activeMultiPageIndex}
              onPageChange={setActiveMultiPageIndex}
              isInteractiveWebCard={true}
              allowBrandingRemoval={effectiveAllowBrandingRemoval}
              disableAnimations={reducedMotionPreview}
              videoPreviewActive={Boolean(workingCard.videoPreviewConfig?.enabled) && !reducedMotionPreview}
              maxMultiPages={entitlements.maxMultiPageCount}
              hideVenuePrivacy={Boolean(activeWedding.privacy?.hideVenue)}
              onVisitWeddingWebsite={(slug) => {
                setFullscreenOpen(false);
                onOpenPublicWeddingWebsite(slug);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
