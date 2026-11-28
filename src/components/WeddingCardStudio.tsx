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
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  SavedWeddingCard,
  WEDDING_CARD_FORMATS,
  WEDDING_CARD_EVENT_CATEGORIES,
  WeddingCardEventCategory,
  WeddingCardFormatId,
  WeddingCardTemplateId,
  CardFontStyleId,
  CardOrnamentStyleId,
  CardBorderStyleId,
  buildDefaultCardFromWedding,
  buildDefaultWhatsAppShareMessage,
  resolveCardTemplate,
} from '../data/weddingCardData';
import { SHAGUNLY_IMAGES } from '../data/shagunlyData';
import { getDynamicWeddingUrl, sanitizeUserText } from '../utils/slugEngine';
import { WeddingCardCanvasPreview } from './WeddingCardCanvasPreview';
import { TemplateGallery } from './TemplateGallery';
import {
  exportWeddingCardAsImage,
  exportWeddingCardAsClickablePdf,
} from '../utils/weddingCardExporter';

type StudioSubTab =
  | 'create'
  | 'templates'
  | 'saved-cards'
  | 'editor'
  | 'preview'
  | 'download-share';

type EditorLeftPanelSection =
  | 'templates'
  | 'couple-info'
  | 'events'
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
    activeCoupleCards,
    cardTemplates,
    managedShagunMessages,
    managedQrCaptions,
    saveWeddingCard,
    duplicateWeddingCard,
    renameWeddingCard,
    deleteWeddingCard,
    recordCardDownload,
  } = useTenant();

  const [studioTab, setStudioTab] = useState<StudioSubTab>('editor');
  const [leftSection, setLeftSection] = useState<EditorLeftPanelSection>('couple-info');
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<string>('All');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [fullscreenOpen, setFullscreenOpen] = useState<boolean>(false);
  const [activeMultiPageIndex, setActiveMultiPageIndex] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Active working card state + Undo/Redo history stack
  const [workingCard, setWorkingCard] = useState<SavedWeddingCard>(() => {
    if (activeCoupleCards.length > 0) {
      return activeCoupleCards[0];
    }
    return buildDefaultCardFromWedding(activeWedding, 'royal-heritage', 'Main Wedding Invitation');
  });

  const [historyStack, setHistoryStack] = useState<SavedWeddingCard[]>([]);
  const [redoStack, setRedoStack] = useState<SavedWeddingCard[]>([]);

  // Quick Create Modal / Panel state
  const [newCardTitle, setNewCardTitle] = useState<string>('Main Wedding Invitation');
  const [newCardTemplateId, setNewCardTemplateId] =
    useState<WeddingCardTemplateId>('royal-heritage');
  const [newCardFormatId, setNewCardFormatId] =
    useState<WeddingCardFormatId>('premium-portrait');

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

  // Re-sync workingCard when active couple tenant switches
  useEffect(() => {
    const coupleCards = activeCoupleCards;
    if (coupleCards.length > 0) {
      setWorkingCard(coupleCards[0]);
    } else {
      setWorkingCard(
        buildDefaultCardFromWedding(activeWedding, 'royal-heritage', 'Main Wedding Invitation')
      );
    }
    setHistoryStack([]);
    setRedoStack([]);
  }, [activeWedding.id]);

  // Keep personalisedWebsiteUrl synced to active couple's dynamic URL
  const coupleDynamicUrl = getDynamicWeddingUrl(activeWedding.slug);
  useEffect(() => {
    if (workingCard.weddingSlug === activeWedding.slug && workingCard.personalisedWebsiteUrl !== coupleDynamicUrl) {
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
    }));
    onNotify(`Applied "${tpl.name}" template with its distinct layout, typography, and motifs.`);
  };

  const handleCreateNewAutoPopulatedCard = (
    templateIdOverride?: WeddingCardTemplateId,
    titleOverride?: string
  ) => {
    const tplId = templateIdOverride || newCardTemplateId || 'royal-heritage';
    const title = sanitizeUserText(titleOverride || newCardTitle || 'Wedding Invitation', 100);
    const freshCard = buildDefaultCardFromWedding(activeWedding, tplId, title);
    freshCard.formatId = newCardFormatId;
    freshCard.cardMode = newCardFormatId === 'multi-page' ? 'multi-page' : 'single-page';
    const saved = saveWeddingCard(freshCard, false);
    setWorkingCard(saved);
    setHistoryStack([]);
    setRedoStack([]);
    setStudioTab('editor');
    onNotify(
      `Created "${saved.cardTitle}" auto-populated with ${activeWedding.coupleNames}'s wedding details and /w/${activeWedding.slug} QR code!`
    );
  };

  const handleSaveCard = (asDraft: boolean) => {
    const toSave: SavedWeddingCard = {
      ...workingCard,
      status: asDraft ? 'draft' : 'published',
    };
    const saved = saveWeddingCard(toSave, asDraft);
    setWorkingCard(saved);
    onNotify(
      asDraft
        ? `Saved "${saved.cardTitle}" as a private draft.`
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
    const title = sanitizeUserText(newEventName || newEventCategory, 100);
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
    onNotify(`Added "${item.eventName}" ceremony to this wedding card.`);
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

  const handleExportImage = async (fmt: 'png' | 'jpg') => {
    setIsExporting(true);
    try {
      await exportWeddingCardAsImage(
        workingCard,
        fmt,
        cardTemplates,
        activeMultiPageIndex
      );
      recordCardDownload(workingCard.id);
      onNotify(
        `Downloaded high-resolution ${fmt.toUpperCase()} wedding card with scannable QR code & readable URL!`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      await exportWeddingCardAsClickablePdf(workingCard, cardTemplates);
      recordCardDownload(workingCard.id);
      onNotify(
        `Downloaded PDF wedding invitation with clickable ${workingCard.personalisedWebsiteUrl} link & scannable QR code!`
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
      await exportWeddingCardAsClickablePdf(printableCard, cardTemplates);
      recordCardDownload(workingCard.id);
      onNotify(
        `Downloaded print-ready ${printableFmt === 'printable-a4' ? 'A4' : 'A5'} PDF wedding invitation!`
      );
    } finally {
      setIsExporting(false);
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
    const textToShare = workingCard.whatsAppMessage || buildDefaultWhatsAppShareMessage(
      workingCard.coupleNamesDisplay,
      workingCard.personalisedWebsiteUrl
    );

    // Use native device Web Share API if available, otherwise open WhatsApp link
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${workingCard.coupleNamesDisplay} — Wedding Invitation`,
          text: textToShare,
          url: workingCard.personalisedWebsiteUrl,
        });
        onNotify('Shared wedding invitation via native device sharing!');
        return;
      } catch {
        // Fallback to WhatsApp URL below
      }
    }

    const encoded = encodeURIComponent(textToShare);
    window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
    onNotify('Opened WhatsApp with your personalised invitation message and clickable wedding website URL!');
  };

  const enabledTemplates = cardTemplates
    .filter((t) => t.isEnabled || t.id === workingCard.templateId)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const filteredTemplates =
    templateCategoryFilter === 'All'
      ? enabledTemplates
      : enabledTemplates.filter((t) => t.category === templateCategoryFilter);

  const availablePhotos = Array.from(
    new Set([
      activeWedding.coupleImage,
      activeWedding.heroImage,
      ...(activeWedding.gallery || []).map((g) => g.url),
      SHAGUNLY_IMAGES.demoCouple,
      SHAGUNLY_IMAGES.heroWedding,
      SHAGUNLY_IMAGES.themePalace,
    ].filter(Boolean))
  );

  return (
    <div className="space-y-6">
      {/* Studio Header & 6 Primary Sub-Navigation Options */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#782F40] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#9C6A2C]" />
              <span>ShagunShri Digital Wedding Card Studio · Shagun se sapno tak...</span>
            </div>
            <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
              Wedding Card Studio — {activeWedding.coupleNames}
            </h1>
            <p className="text-xs sm:text-sm text-[#262626]/75">
              Automatically populated from your wedding website (<code>/w/{activeWedding.slug}</code>).
              Customise your invitation without modifying your original website data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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

        {/* 6 Required Studio Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E4D5C3]">
          {[
            { id: 'create' as StudioSubTab, label: 'Create Wedding Card', icon: Plus },
            { id: 'templates' as StudioSubTab, label: 'Explore Templates (10)', icon: LayoutGrid },
            {
              id: 'saved-cards' as StudioSubTab,
              label: `My Saved Cards (${activeCoupleCards.length})`,
              icon: FolderHeart,
            },
            { id: 'editor' as StudioSubTab, label: 'Edit Wedding Card', icon: Edit3 },
            { id: 'preview' as StudioSubTab, label: 'Preview Card', icon: Eye },
            { id: 'download-share' as StudioSubTab, label: 'Download and Share', icon: Share2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = studioTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStudioTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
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
              Automatic Wedding Information Population
            </div>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
              Create a New Digital Wedding Card
            </h2>
            <p className="text-xs sm:text-sm text-[#262626]/75">
              We automatically populate your partners&rsquo; names, wedding date, ceremonies,
              photographs, scannable QR code, and <code>{coupleDynamicUrl}</code> link. Just choose
              a card title, template, and format to begin.
            </p>
          </div>

          {/* Summary of Auto-Fetched Couple Data */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-[#9C6A2C] font-semibold">Auto-Fetched Couple</div>
              <div className="font-bold text-[#262626] mt-0.5">{activeWedding.coupleNames}</div>
            </div>
            <div>
              <div className="text-[#9C6A2C] font-semibold">Wedding Date &amp; City</div>
              <div className="font-bold text-[#262626] mt-0.5">
                {activeWedding.weddingDate} · {activeWedding.city}
              </div>
            </div>
            <div>
              <div className="text-[#9C6A2C] font-semibold">Personalised Website URL</div>
              <div className="font-mono font-bold text-[#782F40] mt-0.5 truncate">
                {coupleDynamicUrl}
              </div>
            </div>
            <div>
              <div className="text-[#9C6A2C] font-semibold">Ceremonies &amp; Photos</div>
              <div className="font-bold text-[#262626] mt-0.5">
                {activeWedding.events.length} Events · Public Cover Photo Ready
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
                Select Starting Template (All 10 Free)
              </label>
              <select
                value={newCardTemplateId}
                onChange={(e) => setNewCardTemplateId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C3] text-xs bg-white"
              >
                {enabledTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.category} ({t.tier})
                  </option>
                ))}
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
          TAB 2: EXPLORE TEMPLATES (10 Distinct Templates with Hover-to-Zoom & Preview/Select)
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
          onSelectTemplate={(templateId) => {
            handleApplyTemplate(templateId);
            setStudioTab('editor');
          }}
          onCreateNewCardWithTemplate={(templateId, title) =>
            handleCreateNewAutoPopulatedCard(templateId, title)
          }
          onOpenWeddingWebsite={() => onOpenPublicWeddingWebsite(activeWedding.slug)}
        />
      )}

      {/* =====================================================================
          TAB 3: MY SAVED CARDS (Multi-Card Tenant Management)
      ===================================================================== */}
      {studioTab === 'saved-cards' && (
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#782F40]">
                Tenant-Isolated Saved Cards for {activeWedding.coupleNames} (/w/{activeWedding.slug})
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
                My Saved Wedding Cards ({activeCoupleCards.length})
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setStudioTab('create')}
              className="px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Additional Wedding Card</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeCoupleCards.map((savedCard) => {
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
                              onNotify('Renamed wedding card.');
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
                            <span className="uppercase">{savedCard.status}</span>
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
                        {savedCard.personalisedWebsiteUrl}
                      </div>
                    </div>

                    <div className="text-[11px] text-[#262626]/70 flex items-center justify-between tabular-nums">
                      <span>Downloads: {savedCard.downloadsCount || 0}</span>
                      <span>·</span>
                      <span>Web Card Visits: {savedCard.invitationVisitsCount || 0}</span>
                    </div>
                  </div>

                  {/* Card Actions: Edit, Rename, Duplicate, Download, Share, Delete */}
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

                    <div className="flex items-center justify-between gap-1.5">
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

                      {onOpenWebInvitationCard && savedCard.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => onOpenWebInvitationCard(savedCard.cardSlug)}
                          className="flex-1 py-1.5 px-2 rounded bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 text-[11px] font-semibold text-[#782F40] cursor-pointer"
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
          TAB 4: EDIT WEDDING CARD (Canva-Style 3-Panel Designer)
      ===================================================================== */}
      {studioTab === 'editor' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL (4 Cols): Templates & Customisation Controls */}
          <div className="xl:col-span-4 bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-5">
            {/* Sub-tab selector inside Left Panel */}
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-1.5 p-1 bg-[#FAF7F2] rounded-xl border border-[#E4D5C3]">
              {[
                { id: 'couple-info' as EditorLeftPanelSection, label: '1. Wording & Info', icon: Users },
                { id: 'templates' as EditorLeftPanelSection, label: '2. Templates (10)', icon: LayoutGrid },
                { id: 'events' as EditorLeftPanelSection, label: '3. Ceremonies', icon: Calendar },
                { id: 'styling' as EditorLeftPanelSection, label: '4. Fonts & Style', icon: Palette },
              ].map((sec) => {
                const Icon = sec.icon;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setLeftSection(sec.id)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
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

            {/* Section 1: Couple Names, Parents, Wording, Date, Venue & Photo */}
            {leftSection === 'couple-info' && (
              <div className="space-y-3.5">
                <div className="text-xs font-semibold text-[#782F40]">
                  Card Text &amp; Couple Details (English &amp; Hindi Supported)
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

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    Auspicious Header Invocation (English or Hindi)
                  </label>
                  <input
                    type="text"
                    value={workingCard.auspiciousInvocation}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        auspiciousInvocation: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Partner One Name
                    </label>
                    <input
                      type="text"
                      value={workingCard.partnerOneName}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          partnerOneName: val,
                          coupleNamesDisplay: `${val.split(' ')[0] || val} & ${prev.partnerTwoName.split(' ')[0] || prev.partnerTwoName}`,
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Partner Two Name
                    </label>
                    <input
                      type="text"
                      value={workingCard.partnerTwoName}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          partnerTwoName: val,
                          coupleNamesDisplay: `${prev.partnerOneName.split(' ')[0] || prev.partnerOneName} & ${val.split(' ')[0] || val}`,
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    Displayed Couple Headline (Supports English or Hindi: आरव संग अनन्या)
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
                    Invitation Wording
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
                      Wedding Date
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
                      Wedding Time / Muhurat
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
                      Wedding Venue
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
                      City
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

                {/* Couple Photograph Control */}
                <div className="pt-2 border-t border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-[#262626]">
                      Include Couple Photograph on Card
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
                            className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                              workingCard.couplePhotoUrl === photoUrl
                                ? 'border-[#782F40]'
                                : 'border-transparent opacity-75'
                            }`}
                          >
                            <img
                              src={photoUrl}
                              alt={`Couple option ${idx + 1}`}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ))}
                      </div>
                      <input
                        type="url"
                        value={workingCard.couplePhotoUrl}
                        onChange={(e) =>
                          updateCardWithHistory((prev) => ({
                            ...prev,
                            couplePhotoUrl: e.target.value,
                          }))
                        }
                        placeholder="Or paste authorised Cloudinary / HTTPS photo URL"
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Section 2: Quick Template Switcher */}
            {leftSection === 'templates' && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#782F40]">
                  Switch Template (10 Distinct Layouts · All Free)
                </div>
                <div className="grid grid-cols-1 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
                  {enabledTemplates.map((tpl) => {
                    const active = workingCard.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleApplyTemplate(tpl.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                            : 'border-[#E4D5C3] hover:border-[#782F40]/50'
                        }`}
                      >
                        <div
                          className="w-11 h-11 rounded-lg border shrink-0 flex items-center justify-center font-serif-luxury font-bold text-sm"
                          style={{
                            backgroundColor: tpl.backgroundColor,
                            color: tpl.primaryTextColor,
                            borderColor: tpl.accentGoldColor,
                          }}
                        >
                          {tpl.name.slice(0, 2)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#262626] truncate">
                            {tpl.name}
                          </div>
                          <div className="text-[11px] text-[#9C6A2C] truncate">
                            {tpl.category} · {tpl.tier}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 3: Multiple Wedding Ceremonies & Events */}
            {leftSection === 'events' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#782F40]">
                    Wedding Ceremonies &amp; Events ({workingCard.events.length})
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

                {/* Single-Page vs Multi-Page Mode Toggle */}
                <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#262626]">
                    Invitation Page Mode
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          cardMode: 'single-page',
                          formatId:
                            prev.formatId === 'multi-page' ? 'premium-portrait' : prev.formatId,
                        }))
                      }
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        workingCard.cardMode === 'single-page'
                          ? 'bg-[#782F40] text-white'
                          : 'bg-white text-[#262626] border border-[#E4D5C3]'
                      }`}
                    >
                      Single-Page Card
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          cardMode: 'multi-page',
                          formatId: 'multi-page',
                        }))
                      }
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        workingCard.cardMode === 'multi-page'
                          ? 'bg-[#782F40] text-white'
                          : 'bg-white text-[#262626] border border-[#E4D5C3]'
                      }`}
                    >
                      Multi-Page Suite (3 Pages)
                    </button>
                  </div>
                </div>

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
                          value={ev.eventName}
                          onChange={(e) => {
                            const val = e.target.value;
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
                    + Add Ceremony / Event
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
                      placeholder="Event Name (e.g. Royal Sangeet)"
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
                    + Add Ceremony to Wedding Card
                  </button>
                </div>
              </div>
            )}

            {/* Section 4: Colours, Fonts, Borders & Ornaments */}
            {leftSection === 'styling' && (
              <div className="space-y-4">
                <div className="text-xs font-semibold text-[#782F40]">
                  Colours, Typography &amp; Decorative Elements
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
                    Font Style (English &amp; Devanagari Hindi Ready)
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
                    <option value="cormorant-serif">Cormorant Garamond Luxury Serif</option>
                    <option value="classic-imperial">Classic Imperial Heritage Serif</option>
                    <option value="devanagari-classic">Noto Serif Devanagari &amp; Cormorant Bilingual</option>
                    <option value="modern-editorial">Plus Jakarta Modern Editorial Sans</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                      Font Size Scale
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
                      <option value="medium">Balanced (Medium)</option>
                      <option value="large">Grand (Large)</option>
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
              </div>
            )}
          </div>

          {/* CENTRE PANEL (5 Cols): Live Wedding Card Preview + Undo/Redo/Viewport Toolbar */}
          <div className="xl:col-span-5 space-y-4">
            {/* Top Preview Toolbar */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-3 flex flex-wrap items-center justify-between gap-2">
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
                  onClick={() => setPreviewDevice('desktop')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    previewDevice === 'desktop'
                      ? 'bg-[#782F40] text-white'
                      : 'bg-[#FAF7F2] text-[#262626]'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  <span>Card</span>
                </button>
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
                  <span>Mobile</span>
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

            {/* Live Card Viewport */}
            <div
              className={`mx-auto transition-all ${
                previewDevice === 'mobile'
                  ? 'max-w-[375px] p-3 rounded-[36px] bg-[#262626] shadow-xl border-4 border-[#B89A5E]/40'
                  : 'w-full'
              }`}
            >
              <WeddingCardCanvasPreview
                card={workingCard}
                customTemplates={cardTemplates}
                activePageIndex={activeMultiPageIndex}
                onPageChange={setActiveMultiPageIndex}
                onVisitWeddingWebsite={onOpenPublicWeddingWebsite}
              />
            </div>
          </div>

          {/* RIGHT PANEL (3 Cols): Polite Shagun Request, QR Code & URL, Formats & Export */}
          <div className="xl:col-span-3 space-y-5">
            {/* 1. Polite Shagun Request Section ("Your Blessings, Our Dreams") */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#782F40]">
                  <HeartHandshake className="w-4 h-4 text-[#9C6A2C]" />
                  <span>Your Blessings, Our Dreams</span>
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
                <span>Website URL &amp; QR Code</span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
                <div className="text-[10px] font-semibold text-[#9C6A2C]">
                  Auto-Linked Couple Wedding Website
                </div>
                <div className="font-mono text-[11px] font-bold text-[#782F40] break-all">
                  {workingCard.personalisedWebsiteUrl}
                </div>
              </div>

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
                    QR Code Size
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
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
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
                  placeholder="Custom QR code caption"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 items-center">
                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    URL Text Colour
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={workingCard.websiteUrlTextColor}
                      onChange={(e) =>
                        updateCardWithHistory((prev) => ({
                          ...prev,
                          websiteUrlTextColor: e.target.value,
                        }))
                      }
                      className="w-7 h-7 rounded border border-[#E4D5C3] cursor-pointer"
                    />
                    <span className="font-mono text-[11px]">{workingCard.websiteUrlTextColor}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                    Section Placement
                  </label>
                  <select
                    value={workingCard.shagunSectionPlacement}
                    onChange={(e) =>
                      updateCardWithHistory((prev) => ({
                        ...prev,
                        shagunSectionPlacement: e.target.value as 'bottom' | 'above-events',
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-[#E4D5C3] text-xs bg-white"
                  >
                    <option value="bottom">Bottom of Card</option>
                    <option value="above-events">Above Ceremonies</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 3. Card Format & Quick Export Panel */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-5 space-y-3">
              <div className="text-xs font-bold text-[#782F40]">
                Card Format &amp; Quick Download
              </div>
              <select
                value={workingCard.formatId}
                onChange={(e) => {
                  const fmt = e.target.value as WeddingCardFormatId;
                  updateCardWithHistory((prev) => ({
                    ...prev,
                    formatId: fmt,
                    cardMode: fmt === 'multi-page' ? 'multi-page' : 'single-page',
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
                  onClick={handleExportPdf}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <FileText className="w-3.5 h-3.5 text-[#E4D5C3]" />
                  <span>Download PDF (Clickable Website Link)</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleExportImage('png')}
                    className="py-2 px-3 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 text-[#782F40]" />
                    <span>High-Res PNG</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleExportImage('jpg')}
                    className="py-2 px-3 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-[#782F40]" />
                    <span>Download JPG</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleShareViaWhatsApp}
                  className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Share via WhatsApp + Website Link</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: PREVIEW CARD (Dedicated Desktop, Mobile & Fullscreen Preview)
      ===================================================================== */}
      {studioTab === 'preview' && (
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#782F40]">
                Interactive Invitation Preview · {workingCard.cardTitle}
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]">
                Preview Digital Wedding Card
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                <span>Desktop / Print Frame</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  previewDevice === 'mobile'
                    ? 'bg-[#782F40] text-white'
                    : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile Smartphone Frame</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreenOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-[#262626] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fullscreen Preview</span>
              </button>
            </div>
          </div>

          <div
            className={`mx-auto ${
              previewDevice === 'mobile'
                ? 'max-w-[390px] p-3.5 rounded-[40px] bg-[#262626] shadow-2xl border-4 border-[#B89A5E]/40'
                : 'max-w-2xl'
            }`}
          >
            <WeddingCardCanvasPreview
              card={workingCard}
              customTemplates={cardTemplates}
              activePageIndex={activeMultiPageIndex}
              onPageChange={setActiveMultiPageIndex}
              isInteractiveWebCard={true}
              onVisitWeddingWebsite={onOpenPublicWeddingWebsite}
            />
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 6: DOWNLOAD AND SHARE (PNG, JPG, Clickable PDF, Print, WhatsApp & Web Link)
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
                  Download Your Wedding Card
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Clickable PDF Invitation */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#782F40] flex items-center gap-1.5">
                      <FileText className="w-4 h-4" />
                      <span>PDF Invitation (Clickable Website Link)</span>
                    </div>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">
                      Includes an embedded clickable hyperlink on{' '}
                      <code className="text-[#782F40] font-semibold">
                        {workingCard.personalisedWebsiteUrl}
                      </code>{' '}
                      plus your scannable QR code.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={handleExportPdf}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Download Clickable PDF (.pdf)
                  </button>
                </div>

                {/* High-Resolution PNG & JPG */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#262626] flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#782F40]" />
                      <span>High-Resolution PNG &amp; JPG Images</span>
                    </div>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">
                      Static image files display your complete readable wedding website URL and
                      scannable QR code (note: static PNG/JPG images do not support embedded
                      clickable hyperlinks; share with the accompanying WhatsApp message below).
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleExportImage('png')}
                      className="py-2.5 px-3 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Download PNG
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

                {/* Printable A5 & A4 Invitations */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#262626] flex items-center gap-1.5">
                      <Printer className="w-4 h-4 text-[#782F40]" />
                      <span>Printable A5 &amp; A4 Physical Wedding Cards</span>
                    </div>
                    <p className="text-xs text-[#262626]/75">
                      Formatted with high-contrast QR quiet zones so guests can scan directly from
                      printed paper invitations.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleExportPrintableFormat('printable-a5')}
                      className="px-4 py-2.5 rounded-lg bg-white hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
                    >
                      Printable A5 PDF
                    </button>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleExportPrintableFormat('printable-a4')}
                      className="px-4 py-2.5 rounded-lg bg-white hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
                    >
                      Printable A4 PDF
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. WhatsApp Sharing & Accompanying Clickable Website URL Message */}
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-emerald-800">
                    WhatsApp Invitation Companion Message
                  </div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Share Through WhatsApp with Clickable Website Link
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateCardWithHistory((prev) => ({
                      ...prev,
                      whatsAppMessage: buildDefaultWhatsAppShareMessage(
                        prev.coupleNamesDisplay,
                        prev.personalisedWebsiteUrl
                      ),
                    }))
                  }
                  className="text-xs font-semibold text-[#782F40] underline cursor-pointer"
                >
                  Reset Suggested Message
                </button>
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
                  <span>Share via WhatsApp</span>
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
                    <span>Copy Link</span>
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
              onVisitWeddingWebsite={onOpenPublicWeddingWebsite}
            />
          </div>
        </div>
      )}

      {/* Fullscreen Preview Modal */}
      {fullscreenOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl my-auto space-y-3">
            <div className="flex items-center justify-between bg-white/95 rounded-xl px-4 py-2.5 border border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#782F40]">
                {workingCard.coupleNamesDisplay} — {workingCard.cardTitle} (Fullscreen Preview)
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
