import React, { useState } from 'react';
import {
  Eye,
  CheckCircle2,
  Sparkles,
  Plus,
  X,
  Smartphone,
  Monitor,
  Palette,
  Layers,
  Lock,
  Crown,
} from 'lucide-react';
import {
  WeddingCardTemplateSpec,
  WeddingCardTemplateId,
  WeddingCardTemplateCategoryGroup,
  SavedWeddingCard,
  WEDDING_CARD_TEMPLATES,
} from '../data/weddingCardData';
import {
  TEMPLATE_CATEGORY_GROUPS,
  isCardTemplateUnlocked,
  type InvitationStudioEntitlementSnapshot,
} from '../utils/advancedInvitationEngine';
import { getCelebrationProfile, normalizeCelebrationCategorySlug } from '../data/celebrationProfiles';
import { WeddingCardCanvasPreview } from './WeddingCardCanvasPreview';

export interface TemplateGalleryProps {
  templates?: WeddingCardTemplateSpec[];
  selectedTemplateId: WeddingCardTemplateId;
  workingCard: SavedWeddingCard;
  coupleNames: string;
  weddingDate: string;
  city: string;
  personalisedWebsiteUrl: string;
  celebrationCategory?: string;
  entitlements?: InvitationStudioEntitlementSnapshot;
  onSelectTemplate: (templateId: WeddingCardTemplateId) => void;
  onPreviewTemplate?: (templateId: WeddingCardTemplateId) => void;
  onCreateNewCardWithTemplate?: (templateId: WeddingCardTemplateId, title: string) => void;
  onOpenWeddingWebsite?: (url: string) => void;
  onRequestUpgradeNotice?: (message: string) => void;
}

export const TemplateGallery: React.FC<TemplateGalleryProps> = ({
  templates = WEDDING_CARD_TEMPLATES,
  selectedTemplateId,
  workingCard,
  coupleNames,
  weddingDate,
  city,
  personalisedWebsiteUrl,
  celebrationCategory,
  entitlements,
  onSelectTemplate,
  onPreviewTemplate,
  onCreateNewCardWithTemplate,
  onOpenWeddingWebsite,
  onRequestUpgradeNotice,
}) => {
  const [groupFilter, setGroupFilter] = useState<
    'all' | 'recommended' | WeddingCardTemplateCategoryGroup
  >('all');
  const [previewModalTemplate, setPreviewModalTemplate] =
    useState<WeddingCardTemplateSpec | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewPageIndex, setPreviewPageIndex] = useState<number>(0);

  const normalizedCelebrationSlug = normalizeCelebrationCategorySlug(
    celebrationCategory || workingCard.celebrationCategory
  );
  const celebrationProfile = getCelebrationProfile(normalizedCelebrationSlug);

  const visibleTemplates = templates
    .filter((t) => t.isEnabled || t.id === selectedTemplateId)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const filteredTemplates = visibleTemplates.filter((t) => {
    if (groupFilter === 'all') return true;
    if (groupFilter === 'recommended') {
      return (t.recommendedCategories || []).includes(normalizedCelebrationSlug);
    }
    return t.templateCategoryGroup === groupFilter;
  });

  const buildTemplatePreviewCard = (tpl: WeddingCardTemplateSpec): SavedWeddingCard => ({
    ...workingCard,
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
  });

  const checkAccess = (tpl: WeddingCardTemplateSpec) => {
    if (!entitlements) {
      return {
        unlocked: true,
        requiredTierLabel: tpl.tier,
        reason: undefined,
      };
    }
    return isCardTemplateUnlocked({
      template: tpl,
      entitlements,
      existingCardTemplateId: workingCard.templateId,
    });
  };

  const handlePreviewClick = (tpl: WeddingCardTemplateSpec) => {
    setPreviewModalTemplate(tpl);
    setPreviewPageIndex(0);
    if (onPreviewTemplate) {
      onPreviewTemplate(tpl.id);
    }
  };

  const handleAttemptSelect = (tpl: WeddingCardTemplateSpec) => {
    const access = checkAccess(tpl);
    if (!access.unlocked) {
      onRequestUpgradeNotice?.(
        access.reason || `"${tpl.name}" requires ${access.requiredTierLabel}.`
      );
      return;
    }
    onSelectTemplate(tpl.id);
  };

  const handleAttemptCreateNew = (tpl: WeddingCardTemplateSpec) => {
    const access = checkAccess(tpl);
    if (!access.unlocked) {
      onRequestUpgradeNotice?.(
        access.reason || `"${tpl.name}" requires ${access.requiredTierLabel}.`
      );
      return;
    }
    onCreateNewCardWithTemplate?.(tpl.id, `${tpl.name} Invitation`);
  };

  const previewModalAccess = previewModalTemplate ? checkAccess(previewModalTemplate) : null;

  return (
    <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
      {/* Header & Collection Filter Bar */}
      <div className="flex flex-col gap-4 border-b border-[#E4D5C3]/70 pb-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#782F40] tracking-wide">
              {visibleTemplates.length} Curated Indian Invitation Templates · Tiered &amp; Category-Aligned
            </div>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626] mt-0.5">
              Invitation Template Gallery
            </h2>
            <p className="text-xs text-[#262626]/70 mt-1">
              Hover to inspect details, click <strong>Preview</strong> on any card (including
              Exclusive Shahi), or click <strong>Select</strong> to apply to your working invitation.
            </p>
          </div>

          {entitlements && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs space-y-0.5 shrink-0">
              <div className="font-bold text-[#782F40]">
                Active Plan: {entitlements.planName}
              </div>
              <div className="text-[#262626]/75 tabular-nums">
                Unlocked Catalog Tier: up to {entitlements.unlockedCardTemplatesLimit} templates
                {entitlements.canUseExclusiveShahiTemplates ? ' (Includes Exclusive Shahi)' : ''}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {TEMPLATE_CATEGORY_GROUPS.map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => setGroupFilter(grp.id)}
              title={grp.description}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 cursor-pointer ${
                groupFilter === grp.id
                  ? 'bg-[#782F40] text-white shadow-[0_6px_16px_-6px_rgba(120,47,64,0.4)]'
                  : 'bg-[#FAF7F2] text-[#262626] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3]'
              }`}
            >
              {grp.id === 'all'
                ? `All Collections (${visibleTemplates.length})`
                : grp.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setGroupFilter('recommended')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 cursor-pointer inline-flex items-center gap-1.5 ${
              groupFilter === 'recommended'
                ? 'bg-[#9C6A2C] text-white shadow-[0_6px_16px_-6px_rgba(156,106,44,0.4)]'
                : 'bg-[#FAF7F2] text-[#782F40] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>For {celebrationProfile.shortTag}</span>
          </button>
        </div>
      </div>

      {/* Grid of Invitation Templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredTemplates.map((tpl) => {
          const isSelected = selectedTemplateId === tpl.id;
          const access = checkAccess(tpl);
          const isExclusive =
            tpl.tierCategory === 'exclusive' ||
            tpl.templateCategoryGroup === 'exclusive_shahi' ||
            tpl.tier === 'Future Premium Preview';
          const isRecommended = (tpl.recommendedCategories || []).includes(
            normalizedCelebrationSlug
          );

          return (
            <div
              key={tpl.id}
              className={`group rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all duration-500 hover:-translate-y-1 ${
                isSelected
                  ? 'border-[#782F40] ring-2 ring-[#782F40]/20 bg-[#FAF7F2]/80 shadow-[0_12px_30px_-14px_rgba(120,47,64,0.25)]'
                  : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E] hover:shadow-[0_14px_32px_-16px_rgba(38,38,38,0.16)]'
              }`}
            >
              <div className="space-y-3.5">
                {/* Hover-to-Zoom Visual Invitation Card Preview Container with Liquid Foil Sheen */}
                <div
                  onClick={() => handlePreviewClick(tpl)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePreviewClick(tpl);
                    }
                  }}
                  className="shagun-liquid-sheen-target shagun-liquid-sheen-auto relative rounded-xl overflow-hidden border border-[#E4D5C3] cursor-pointer select-none"
                  style={{
                    backgroundColor: tpl.backgroundColor,
                  }}
                >
                  {/* Zoomable Card Miniature Canvas */}
                  <div
                    className="p-5 transition-transform duration-700 ease-out group-hover:scale-[1.035] text-center space-y-2.5"
                    style={{
                      backgroundColor: tpl.backgroundColor,
                      backgroundImage: `radial-gradient(circle at 20% 15%, ${tpl.accentGoldColor}24 0%, transparent 55%)`,
                      color: tpl.primaryTextColor,
                    }}
                  >
                    <div
                      className={`relative p-4 space-y-2 transition-all ${
                        tpl.borderStyle === 'mughlai-arch'
                          ? 'rounded-t-3xl rounded-b-lg border-2'
                          : tpl.borderStyle === 'double-hairline'
                            ? 'rounded-lg border-2 outline-1 outline-offset-[-5px]'
                            : tpl.borderStyle === 'palace-pillars'
                              ? 'rounded-xl border-2 border-dashed'
                              : 'rounded-lg border'
                      }`}
                      style={{
                        borderColor: tpl.accentGoldColor,
                        outlineColor: tpl.accentGoldColor,
                        backgroundColor: `${tpl.secondaryBgColor}92`,
                      }}
                    >
                      {/* Corner Filigree Micro-Flourish */}
                      <svg
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1.5 left-1.5 w-4 h-4 opacity-70"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path d="M2 12V3a1 1 0 0 1 1-1h9" stroke={tpl.accentGoldColor} strokeWidth="1.5" />
                      </svg>
                      <svg
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1.5 right-1.5 w-4 h-4 opacity-70 -scale-x-100"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path d="M2 12V3a1 1 0 0 1 1-1h9" stroke={tpl.accentGoldColor} strokeWidth="1.5" />
                      </svg>
                      <div
                        className="text-[10px] font-semibold tracking-widest uppercase"
                        style={{ color: tpl.accentGoldColor }}
                      >
                        ॥ श्री गणेशाय नमः ॥
                      </div>

                      <div
                        className="text-[10px] uppercase tracking-[0.18em] opacity-85"
                        style={{ color: tpl.secondaryTextColor }}
                      >
                        {celebrationProfile.shortTag} Invitation
                      </div>

                      <div
                        className="font-serif-luxury text-xl sm:text-2xl font-bold leading-tight py-0.5"
                        style={{ color: tpl.primaryTextColor }}
                      >
                        {coupleNames}
                      </div>

                      <div
                        className="w-12 h-px mx-auto"
                        style={{ backgroundColor: tpl.accentGoldColor }}
                      />

                      <div
                        className="text-[11px] font-medium"
                        style={{ color: tpl.secondaryTextColor }}
                      >
                        {weddingDate} · {city}
                      </div>

                      <div
                        className="text-[10px] italic opacity-90 pt-0.5 line-clamp-1"
                        style={{ color: tpl.secondaryTextColor }}
                      >
                        “Your Blessings, Our Dreams”
                      </div>

                      <div
                        className="text-[10px] font-mono pt-1 truncate"
                        style={{ color: tpl.urlTextColor }}
                      >
                        {personalisedWebsiteUrl}
                      </div>
                    </div>
                  </div>

                  {/* Subtle Hover Overlay Prompt */}
                  <div className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-300 flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 px-3 py-1.5 rounded-lg bg-[#262626]/90 text-[#FAF7F2] text-[11px] font-semibold inline-flex items-center gap-1.5 shadow">
                      <Eye className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Click to Preview Full Card
                    </span>
                  </div>

                  {/* Top-Left Collection / Recommended Indicator */}
                  {isRecommended && !isSelected && (
                    <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#FAF7F2]/95 text-[#782F40] border border-[#E4D5C3] text-[10px] font-semibold shadow-2xs">
                      Suggested for {celebrationProfile.shortTag}
                    </div>
                  )}

                  {/* Active or Lock indicator badge */}
                  {isSelected ? (
                    <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-[#782F40] text-[#FAF7F2] text-[10px] font-semibold inline-flex items-center gap-1 shadow">
                      <CheckCircle2 className="w-3 h-3 text-[#D4AF37]" />
                      Selected
                    </div>
                  ) : !access.unlocked ? (
                    <div className="absolute top-2.5 right-2.5 px-2 py-1 rounded-md bg-[#262626]/90 text-[#FAF7F2] text-[10px] font-semibold inline-flex items-center gap-1 shadow">
                      <Lock className="w-3 h-3 text-[#D4AF37]" />
                      <span>{isExclusive ? 'Shahi / ₹149' : access.requiredTierLabel}</span>
                    </div>
                  ) : null}
                </div>

                {/* Template Metadata & Color Swatches (Zero-Pill Editorial Hierarchy) */}
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif-luxury text-lg font-bold text-[#262626] group-hover:text-[#782F40] transition-colors">
                      {tpl.name}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 ${
                        isExclusive
                          ? 'text-amber-800'
                          : access.unlocked
                            ? 'text-emerald-800'
                            : 'text-[#782F40]'
                      }`}
                    >
                      {isExclusive && <Crown className="w-3 h-3" />}
                      {access.unlocked ? access.requiredTierLabel : access.requiredTierLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#9C6A2C] font-medium">
                    <span>
                      {tpl.category}
                      {tpl.defaultAnimationEffect ? ` · ${tpl.defaultAnimationEffect}` : ''}
                    </span>
                    <div className="flex items-center gap-1" title="Template Palette">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 inline-block"
                        style={{ backgroundColor: tpl.backgroundColor }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 inline-block"
                        style={{ backgroundColor: tpl.primaryTextColor }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 inline-block"
                        style={{ backgroundColor: tpl.accentGoldColor }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-[#262626]/75 leading-relaxed line-clamp-2">
                    {tpl.description}
                  </p>
                </div>
              </div>

              {/* Action Buttons: 'Preview' (Always Available) and 'Select' / 'Locked Notice' */}
              <div className="flex items-center gap-2 pt-3 border-t border-[#E4D5C3]">
                <button
                  type="button"
                  onClick={() => handlePreviewClick(tpl)}
                  className="py-2 px-3 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/50 border border-[#E4D5C3] text-xs font-semibold text-[#262626] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>Preview</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAttemptSelect(tpl)}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#5E2331] text-white'
                      : access.unlocked
                        ? 'bg-[#782F40] hover:bg-[#5E2331] text-white'
                        : 'bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 text-[#782F40] border border-[#E4D5C3]'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Selected</span>
                    </>
                  ) : access.unlocked ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Select</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-[#782F40]" />
                      <span>Upgrade / Add-On</span>
                    </>
                  )}
                </button>

                {onCreateNewCardWithTemplate && access.unlocked && (
                  <button
                    type="button"
                    onClick={() => handleAttemptCreateNew(tpl)}
                    title={`Create a new saved card using ${tpl.name}`}
                    className="py-2 px-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/50 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Template Preview Modal */}
      {previewModalTemplate && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="shagun-anim-liquid-silk bg-[#FAF7F2] border border-[#E4D5C3] rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl my-auto">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-white border-b border-[#E4D5C3] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-serif-luxury text-xl font-bold text-[#262626]">
                    {previewModalTemplate.name}
                  </span>
                  <span className="text-xs font-semibold text-[#9C6A2C]">
                    · {previewModalAccess?.requiredTierLabel || previewModalTemplate.tier}
                  </span>
                </div>
                <p className="text-xs text-[#9C6A2C] font-medium">
                  {previewModalTemplate.category} · Layout: {previewModalTemplate.layoutVariant}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-[#E4D5C3] bg-[#FAF7F2] p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      previewDevice === 'desktop'
                        ? 'bg-[#782F40] text-white'
                        : 'text-[#262626]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      previewDevice === 'mobile'
                        ? 'bg-[#782F40] text-white'
                        : 'text-[#262626]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Mobile
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewModalTemplate(null)}
                  className="p-2 rounded-lg border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-[#262626] cursor-pointer"
                  aria-label="Close Preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-h-[80vh] overflow-y-auto">
              {/* Live Wedding Card Canvas Preview */}
              <div className="lg:col-span-7 flex flex-col items-center">
                <div
                  className={`w-full transition-all ${
                    previewDevice === 'mobile' ? 'max-w-[360px]' : 'max-w-[460px]'
                  }`}
                >
                  <WeddingCardCanvasPreview
                    card={buildTemplatePreviewCard(previewModalTemplate)}
                    customTemplates={templates}
                    activePageIndex={previewPageIndex}
                    onPageChange={setPreviewPageIndex}
                    onVisitWeddingWebsite={onOpenWeddingWebsite}
                    allowBrandingRemoval={Boolean(entitlements?.canRemoveBranding)}
                    maxMultiPages={entitlements?.maxMultiPageCount || 8}
                    isInteractiveWebCard={true}
                  />
                </div>
              </div>

              {/* Template Specification & Select CTA */}
              <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4D5C3] p-5 space-y-5">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#782F40] uppercase tracking-wider">
                    Template Aesthetic
                  </div>
                  <h4 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    {previewModalTemplate.name}
                  </h4>
                  <p className="text-xs text-[#262626]/80 leading-relaxed">
                    {previewModalTemplate.description}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#E4D5C3] text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#262626]/70 inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#9C6A2C]" />
                      Layout Structure
                    </span>
                    <span className="font-semibold text-[#262626]">
                      {previewModalTemplate.layoutVariant}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#262626]/70">Border Geometry</span>
                    <span className="font-semibold text-[#262626]">
                      {previewModalTemplate.borderStyle}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#262626]/70">Motif Ornament</span>
                    <span className="font-semibold text-[#262626]">
                      {previewModalTemplate.ornamentStyle}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#262626]/70 inline-flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-[#9C6A2C]" />
                      Color Harmony
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-4 h-4 rounded-full border border-black/20"
                        style={{ backgroundColor: previewModalTemplate.backgroundColor }}
                        title={`Canvas: ${previewModalTemplate.backgroundColor}`}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-black/20"
                        style={{ backgroundColor: previewModalTemplate.primaryTextColor }}
                        title={`Primary Text: ${previewModalTemplate.primaryTextColor}`}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-black/20"
                        style={{ backgroundColor: previewModalTemplate.accentGoldColor }}
                        title={`Accent Gold: ${previewModalTemplate.accentGoldColor}`}
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/80 space-y-1">
                  <div className="font-semibold text-[#782F40]">
                    Auto-Populated for {coupleNames}
                  </div>
                  <p>
                    Includes your celebration date ({weddingDate}), ceremony schedule, polite Shagun
                    blessing note, and scannable QR code linking to{' '}
                    <span className="font-mono text-[#782F40]">{personalisedWebsiteUrl}</span>.
                  </p>
                </div>

                {!previewModalAccess?.unlocked && previewModalAccess?.reason && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    {previewModalAccess.reason}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!previewModalAccess?.unlocked) {
                        onRequestUpgradeNotice?.(
                          previewModalAccess?.reason ||
                            `Upgrade to ${previewModalAccess?.requiredTierLabel} to apply this template.`
                        );
                        return;
                      }
                      onSelectTemplate(previewModalTemplate.id);
                      setPreviewModalTemplate(null);
                    }}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                      previewModalAccess?.unlocked
                        ? 'bg-[#782F40] hover:bg-[#5E2331] text-white'
                        : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300'
                    }`}
                  >
                    {previewModalAccess?.unlocked ? (
                      <>
                        <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                        <span>Select This Template</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 text-amber-800" />
                        <span>Locked ({previewModalAccess?.requiredTierLabel})</span>
                      </>
                    )}
                  </button>

                  {onCreateNewCardWithTemplate && previewModalAccess?.unlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        onCreateNewCardWithTemplate(
                          previewModalTemplate.id,
                          `${previewModalTemplate.name} Invitation`
                        );
                        setPreviewModalTemplate(null);
                      }}
                      className="w-full sm:w-auto py-2.5 px-4 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/50 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#782F40]" />
                      <span>New Card</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

