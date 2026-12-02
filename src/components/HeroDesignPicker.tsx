import React, { useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Frame,
  Info,
  Layers,
  Lock,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  HERO_COLLECTION_FILTERS,
  HERO_DECORATIVE_DIVIDERS,
  HERO_DESIGNS_CATALOG,
  HERO_PHOTO_FRAMES,
  getRecommendedHeroDesignsForCategory,
  resolveHeroDesignSpec,
  type HeroCollectionTag,
  type HeroDesignId,
  type HeroDividerId,
  type HeroPhotoFrameId,
} from '../data/heroDesigns';
import {
  canPurchaseHeroDesignAddOn,
  type WebsiteStudioEntitlementSnapshot,
} from '../data/membershipArchitecture';
import { HeroDecorativeDivider } from './HeroSvgMotifs';
import { HeroDesignThumbnail } from './HeroDesignRenderer';

export type HeroPlanFilterMode =
  | 'all'
  | 'included'
  | 'premium'
  | 'shahi_exclusive';

export interface HeroDesignPickerProps {
  celebrationCategory?: string;
  honoreeSample?: string;
  occasionSample?: string;
  primaryColor: string;
  accentColor: string;
  canvasBg: string;
  secondaryAccentColor?: string;
  selectedHeroDesignId?: HeroDesignId;
  selectedFrameId?: HeroPhotoFrameId;
  selectedDividerId?: HeroDividerId;
  heroTagline?: string;
  heroAnimatedDivider?: boolean;
  heroPhotoPlacement?: 'auto' | 'top' | 'left' | 'right' | 'center' | 'background';
  heroDecorIntensity?: 'minimal' | 'balanced' | 'ornate' | 'grand';
  entitlements: WebsiteStudioEntitlementSnapshot;
  weddingId?: string;
  onSelectHeroDesign: (
    designId: HeroDesignId,
    recommendedFrameId?: HeroPhotoFrameId,
    recommendedDividerId?: HeroDividerId
  ) => void;
  onSelectPhotoFrame: (frameId: HeroPhotoFrameId) => void;
  onSelectDivider: (dividerId: HeroDividerId) => void;
  onChangeHeroTagline?: (tagline: string) => void;
  onToggleAnimatedDivider?: (enabled: boolean) => void;
  onChangePhotoPlacement?: (
    placement: 'auto' | 'top' | 'left' | 'right' | 'background'
  ) => void;
  onChangeDecorIntensity?: (intensity: 'minimal' | 'balanced' | 'grand') => void;
  onPurchaseHeroDesignAddOn?: (heroDesignId: HeroDesignId) => {
    success: boolean;
    error?: string;
  };
  onRequestUpgrade?: (requiredTierName: string, reason: string) => void;
  compact?: boolean;
}

export const HeroDesignPicker: React.FC<HeroDesignPickerProps> = ({
  celebrationCategory,
  honoreeSample = 'Aarav & Ananya',
  occasionSample = 'Celebration',
  primaryColor,
  accentColor,
  canvasBg,
  secondaryAccentColor,
  selectedHeroDesignId,
  selectedFrameId,
  selectedDividerId,
  heroTagline = '',
  heroAnimatedDivider = false,
  heroPhotoPlacement = 'auto',
  heroDecorIntensity = 'balanced',
  entitlements,
  onSelectHeroDesign,
  onSelectPhotoFrame,
  onSelectDivider,
  onChangeHeroTagline,
  onToggleAnimatedDivider,
  onChangePhotoPlacement,
  onChangeDecorIntensity,
  onPurchaseHeroDesignAddOn,
  onRequestUpgrade,
  compact = false,
}) => {
  const [collectionFilter, setCollectionFilter] = useState<'All Designs' | HeroCollectionTag>(
    'All Designs'
  );
  const [planFilter, setPlanFilter] = useState<HeroPlanFilterMode>('all');
  const [activeSubPanel, setActiveSubPanel] = useState<'designs' | 'frames' | 'dividers'>(
    'designs'
  );
  const [feedbackNotice, setFeedbackNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const activeSpec = resolveHeroDesignSpec(selectedHeroDesignId, celebrationCategory);
  const activeFrameId: HeroPhotoFrameId = selectedFrameId || activeSpec.defaultFrameId;
  const activeDividerId: HeroDividerId = selectedDividerId || activeSpec.defaultDividerId;

  const isDesignUnlockedForHost = (designId: HeroDesignId): boolean => {
    const spec = HERO_DESIGNS_CATALOG.find((d) => d.id === designId);
    if (!spec) return false;
    if (entitlements.tierOrder >= spec.minTierOrder) return true;
    if (spec.isShahiExclusive || spec.minTierOrder >= 6) return false;
    return (
      entitlements.tierOrder >= 1 &&
      (entitlements.unlockedHeroDesignIds || []).includes(spec.id)
    );
  };

  const recommendedSpecs = useMemo(
    () => getRecommendedHeroDesignsForCategory(celebrationCategory),
    [celebrationCategory]
  );

  const filteredDesigns = useMemo(() => {
    return HERO_DESIGNS_CATALOG.filter((d) => {
      if (
        collectionFilter !== 'All Designs' &&
        !d.collectionTags.includes(collectionFilter)
      ) {
        return false;
      }
      const unlocked = isDesignUnlockedForHost(d.id);
      if (planFilter === 'included' && !unlocked) return false;
      if (planFilter === 'premium' && (unlocked || d.isShahiExclusive)) return false;
      if (planFilter === 'shahi_exclusive' && !d.isShahiExclusive) return false;
      return true;
    });
  }, [collectionFilter, planFilter, entitlements]);

  const activeFrameSpec =
    HERO_PHOTO_FRAMES.find((f) => f.id === activeFrameId) || HERO_PHOTO_FRAMES[0];
  const activeDividerSpec =
    HERO_DECORATIVE_DIVIDERS.find((d) => d.id === activeDividerId) ||
    HERO_DECORATIVE_DIVIDERS[0];

  const activeDesignUnlocked = isDesignUnlockedForHost(activeSpec.id);
  const activeFrameUnlocked = entitlements.tierOrder >= activeFrameSpec.minTierOrder;
  const activeDividerUnlocked = entitlements.tierOrder >= activeDividerSpec.minTierOrder;

  const addOnEligibility = canPurchaseHeroDesignAddOn({
    heroDesignId: activeSpec.id,
    membership: {
      id: 'picker_check',
      weddingId: '',
      ownerUserId: '',
      ownerEmail: '',
      coupleNames: '',
      planId: entitlements.planId,
      planSlug: entitlements.planId,
      planName: entitlements.planName,
      planVersion: 2,
      tierOrder: entitlements.tierOrder,
      baseJoiningFeePaise: entitlements.tierOrder >= 1 ? 49900 : 0,
      baseGuestLimit: 0,
      baseEventLimit: 0,
      baseValidityDays: 0,
      baseAllowedGuests: 0,
      addOnGuests: 0,
      totalAllowedGuests: 0,
      baseAllowedEvents: 0,
      addOnEvents: 0,
      totalAllowedEvents: 0,
      addOnGuestsAllowance: 0,
      addOnEventsAllowance: 0,
      addOnValidityDays: 0,
      totalGuestAllowance: 0,
      totalEventAllowance: 0,
      totalValidityDays: 0,
      guestsUsedCount: 0,
      lifetimeCelebrationsCreatedCount: 0,
      activeCelebrationsCount: 0,
      wishlistItemsLimit: 0,
      wishlistFairUseCap: 0,
      removeBrandingEntitled: entitlements.canRemoveBranding,
      memoriesBookEntitled: entitlements.canUseMemoriesBook,
      customDomainEntitled: entitlements.canPreviewCustomDomainSetup,
      unlockedHeroDesignIds: entitlements.unlockedHeroDesignIds,
      purchasedAddOns: [],
      featureEntitlements: Array.from(entitlements.grantedFeatures),
      totalPaidPaise: 0,
      isComplimentary: false,
      isTestMode: true,
      status: 'active',
      purchasedAtIso: '',
      expiresAtIso: '',
      updatedAtIso: '',
    },
  });

  const handleUnlockOneClick = (designId: HeroDesignId) => {
    if (!onPurchaseHeroDesignAddOn) return;
    const res = onPurchaseHeroDesignAddOn(designId);
    if (res.success) {
      setFeedbackNotice({
        tone: 'success',
        text: 'Header design unlocked for this celebration (₹99 add-on activated in Sandbox Mode).',
      });
    } else {
      setFeedbackNotice({
        tone: 'error',
        text: res.error || 'Could not unlock this design right now.',
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Summary + Theme vs Header Design Clarity */}
      <div className="rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#782F40] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span>Header &amp; Hero Design Studio</span>
            </div>
            <p className="text-[11px] text-[#262626]/70 mt-0.5">
              Included in <span className="font-semibold text-[#262626]">{entitlements.planName}</span>:{' '}
              {entitlements.headerDesignsLimit}/30 Header Designs · {entitlements.photoFramesLimit}/15 Frames ·{' '}
              {entitlements.dividersLimit}/25 Dividers
            </p>
          </div>
          <div className="text-[11px] text-[#262626]/70 bg-white border border-[#E4D5C3] rounded-lg px-2.5 py-1">
            Preview all 30 designs freely in your private draft
          </div>
        </div>
        <p className="text-[11px] text-[#262626]/65 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#B89A5E] shrink-0 mt-0.5" />
          <span>
            Independent from your Website Theme (₹149 overall theme pack). Need just one higher-tier hero look? Paid plans can unlock any non-exclusive Hero Design individually for <strong className="text-[#782F40]">₹99</strong>.
          </span>
        </p>
      </div>

      {/* Sub-navigation: Hero Designs (30) | Photo Frames (15) | Dividers (25) */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E4D5C3] pb-2">
        {[
          { id: 'designs' as const, label: 'Hero Designs (30)', icon: Layers },
          { id: 'frames' as const, label: 'Photo Frames (15)', icon: Frame },
          { id: 'dividers' as const, label: 'Dividers (25)', icon: Wand2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSubPanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubPanel(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#782F40] text-white'
                  : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] hover:bg-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Subtle Non-Blocking Entitlement Notice (when previewing higher-tier element) */}
      {(!activeDesignUnlocked || !activeFrameUnlocked || !activeDividerUnlocked) && (
        <div className="rounded-xl border border-[#B89A5E]/50 bg-[#FFFDF8] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-[#782F40] flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span>
                {!activeDesignUnlocked
                  ? `Previewing "${activeSpec.name}" (${activeSpec.tierName}${activeSpec.isShahiExclusive ? ' Exclusive' : ''})`
                  : !activeFrameUnlocked
                  ? `Previewing "${activeFrameSpec.name}" frame (${activeFrameSpec.tierName})`
                  : `Previewing "${activeDividerSpec.name}" divider (${activeDividerSpec.tierName})`}
              </span>
            </div>
            <p className="text-[11px] text-[#262626]/75">
              {!activeDesignUnlocked && activeSpec.isShahiExclusive
                ? 'Shahi Exclusive designs remain strictly reserved for Shahi members and cannot be unlocked individually for ₹99.'
                : !activeDesignUnlocked && addOnEligibility.allowed
                ? 'You can keep designing freely right now, unlock just this hero design for ₹99, or upgrade your membership when ready to publish.'
                : !activeDesignUnlocked && entitlements.tierOrder === 0
                ? `Preview freely in private draft. Upgrade to Samriddhi (₹499+) to unlock the ₹99 single-design option, or upgrade directly to ${activeSpec.tierName}.`
                : 'Previewing cleanly in your private draft — upgrading unlocks publishing live.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!activeDesignUnlocked &&
              !activeSpec.isShahiExclusive &&
              addOnEligibility.allowed &&
              onPurchaseHeroDesignAddOn && (
                <button
                  type="button"
                  onClick={() => handleUnlockOneClick(activeSpec.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] transition-colors"
                >
                  Unlock for ₹99
                </button>
              )}
            {onRequestUpgrade && (
              <button
                type="button"
                onClick={() =>
                  onRequestUpgrade(
                    !activeDesignUnlocked
                      ? activeSpec.tierName
                      : !activeFrameUnlocked
                      ? activeFrameSpec.tierName
                      : activeDividerSpec.tierName,
                    !activeDesignUnlocked
                      ? `${activeSpec.name} Hero Design`
                      : !activeFrameUnlocked
                      ? `${activeFrameSpec.name} Photo Frame`
                      : `${activeDividerSpec.name} Divider`
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-[#782F40] text-[#782F40] text-xs font-semibold hover:bg-[#FAF7F2] transition-colors"
              >
                Upgrade to{' '}
                {!activeDesignUnlocked
                  ? activeSpec.tierName
                  : !activeFrameUnlocked
                  ? activeFrameSpec.tierName
                  : activeDividerSpec.tierName}
              </button>
            )}
          </div>
        </div>
      )}

      {feedbackNotice && (
        <div
          className={`rounded-lg px-3 py-2 text-xs font-medium border ${
            feedbackNotice.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedbackNotice.text}
        </div>
      )}

      {/* =====================================================================
          TAB 1: 30 HERO DESIGNS GALLERY
         ===================================================================== */}
      {activeSubPanel === 'designs' && (
        <div className="space-y-3">
          {/* Category Recommendations Quick Strip */}
          {recommendedSpecs.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#262626]/65">
                Recommended for {occasionSample}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recommendedSpecs.map((rec) => {
                  const selected = activeSpec.id === rec.id;
                  const unlocked = isDesignUnlockedForHost(rec.id);
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        setFeedbackNotice(null);
                        onSelectHeroDesign(rec.id, rec.defaultFrameId, rec.defaultDividerId);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-[#782F40] text-white border-[#782F40]'
                          : 'bg-white text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                      }`}
                    >
                      <span>{rec.name}</span>
                      {!unlocked && <Lock className="w-3 h-3 opacity-70" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collection + Plan Filter Bars */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-1">
              {HERO_COLLECTION_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCollectionFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    collectionFilter === f.id
                      ? 'bg-[#262626] text-white'
                      : 'bg-[#FAF7F2] text-[#262626]/80 hover:bg-[#EFE6D8]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Tiers (30)' },
                  { id: 'included', label: 'Included in My Plan' },
                  { id: 'premium', label: 'Premium Designs' },
                  { id: 'shahi_exclusive', label: 'Shahi Exclusive' },
                ] as const
              ).map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPlanFilter(pf.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                    planFilter === pf.id
                      ? 'border-[#782F40] bg-[#782F40]/10 text-[#782F40]'
                      : 'border-[#E4D5C3] bg-white text-[#262626]/75 hover:border-[#B89A5E]'
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>
          </div>

          {/* Thumbnail Cards Grid */}
          <div
            className={`grid gap-3 ${
              compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {filteredDesigns.map((design) => {
              const selected = activeSpec.id === design.id;
              const unlocked = isDesignUnlockedForHost(design.id);
              const unlockedViaAddon =
                entitlements.tierOrder < design.minTierOrder &&
                (entitlements.unlockedHeroDesignIds || []).includes(design.id);

              return (
                <div
                  key={design.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setFeedbackNotice(null);
                    onSelectHeroDesign(
                      design.id,
                      design.defaultFrameId,
                      design.defaultDividerId
                    );
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setFeedbackNotice(null);
                      onSelectHeroDesign(
                        design.id,
                        design.defaultFrameId,
                        design.defaultDividerId
                      );
                    }
                  }}
                  className={`group rounded-2xl border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between ${
                    selected
                      ? 'border-[#782F40] ring-2 ring-[#782F40]/20 bg-[#FFFDF9]'
                      : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                  }`}
                >
                  <div className="space-y-2">
                    <HeroDesignThumbnail
                      spec={design}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                      canvasBg={canvasBg}
                      secondaryAccentColor={secondaryAccentColor}
                      honoreeSample={honoreeSample}
                      occasionSample={occasionSample}
                    />
                    <div className="flex items-start justify-between gap-2 px-0.5">
                      <div>
                        <div className="text-xs font-bold text-[#262626] flex items-center gap-1.5">
                          <span>{design.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#782F40]" />}
                        </div>
                        <p className="text-[11px] text-[#262626]/65 line-clamp-2 mt-0.5 leading-snug">
                          {design.summary}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                          design.isShahiExclusive
                            ? 'bg-[#262626] text-[#F3D89B] border-[#B89A5E]'
                            : unlocked
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-[#FAF7F2] text-[#782F40] border-[#E4D5C3]'
                        }`}
                      >
                        {design.isShahiExclusive
                          ? 'Shahi Exclusive'
                          : unlockedViaAddon
                          ? '₹99 Unlocked'
                          : unlocked
                          ? design.tierName
                          : `${design.tierName} · ₹99`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: 15 PHOTOGRAPH FRAMES
         ===================================================================== */}
      {activeSubPanel === 'frames' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {HERO_PHOTO_FRAMES.map((frame) => {
            const selected = activeFrameId === frame.id;
            const unlocked = entitlements.tierOrder >= frame.minTierOrder;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() => onSelectPhotoFrame(frame.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  selected
                    ? 'border-[#782F40] ring-2 ring-[#782F40]/15 bg-[#FFFDF9]'
                    : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#262626]">{frame.name}</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] inline-flex items-center gap-1">
                    {!unlocked && <Lock className="w-2.5 h-2.5" />}
                    {frame.tierName}
                  </span>
                </div>
                <p className="text-[11px] text-[#262626]/65 mt-1 leading-snug">
                  {frame.description}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          TAB 3: 25 DECORATIVE DIVIDERS
         ===================================================================== */}
      {activeSubPanel === 'dividers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {HERO_DECORATIVE_DIVIDERS.map((div) => {
            const selected = activeDividerId === div.id;
            const unlocked = entitlements.tierOrder >= div.minTierOrder;
            return (
              <button
                key={div.id}
                type="button"
                onClick={() => onSelectDivider(div.id)}
                className={`p-3 rounded-xl border text-left transition-all space-y-2 ${
                  selected
                    ? 'border-[#782F40] ring-2 ring-[#782F40]/15 bg-[#FFFDF9]'
                    : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#262626]">{div.name}</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] inline-flex items-center gap-1">
                    {!unlocked && <Lock className="w-2.5 h-2.5" />}
                    {div.tierName}
                  </span>
                </div>
                <div className="rounded-lg bg-[#FAF7F2] py-1.5 border border-[#E4D5C3]/70">
                  <HeroDecorativeDivider
                    dividerId={div.id}
                    primaryColor={primaryColor}
                    accentColor={accentColor}
                    compact
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          PROGRESSIVE HERO CUSTOMISATION CONTROLS (Saubhagya+ / Utsav+ / Maharaja+ / Rajsi+)
         ===================================================================== */}
      <div className="rounded-xl border border-[#E4D5C3] bg-white p-3.5 space-y-3">
        <div className="text-xs font-bold text-[#262626]">Hero Styling Enhancements</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Saubhagya+ Custom Hero Tagline */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
              <span>Hero Subtitle / Tagline</span>
              <span className="text-[#782F40]">
                {entitlements.canUseAdvancedHeroStyling ? 'Included' : 'Saubhagya+'}
              </span>
            </div>
            <input
              type="text"
              value={heroTagline}
              maxLength={120}
              disabled={!entitlements.canUseAdvancedHeroStyling || !onChangeHeroTagline}
              onChange={(e) => onChangeHeroTagline?.(e.target.value)}
              placeholder={
                entitlements.canUseAdvancedHeroStyling
                  ? 'e.g. Two families, one joyful celebration'
                  : 'Unlocks on Saubhagya (₹899)+'
              }
              className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs bg-[#FAF7F2] disabled:opacity-60"
            />
          </div>

          {/* Utsav+ Animated Divider */}
          <div className="flex items-center justify-between rounded-lg border border-[#E4D5C3] bg-[#FAF7F2] px-3 py-2">
            <div>
              <div className="text-xs font-semibold text-[#262626]">Animated Divider Motion</div>
              <div className="text-[11px] text-[#262626]/65">
                {entitlements.canUseAnimatedDividers
                  ? 'Subtle gold shimmer on hero divider'
                  : 'Unlocks on Utsav (₹1,499)+'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(heroAnimatedDivider)}
              disabled={!entitlements.canUseAnimatedDividers || !onToggleAnimatedDivider}
              onChange={(e) => onToggleAnimatedDivider?.(e.target.checked)}
              className="h-4 w-4 accent-[#782F40]"
            />
          </div>

          {/* Maharaja+ Ornament Intensity */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
              <span>Decor Layer Intensity</span>
              <span className="text-[#782F40]">
                {entitlements.canUseLayeredHeroEffects ? 'Included' : 'Maharaja+'}
              </span>
            </div>
            <select
              value={heroDecorIntensity}
              disabled={!entitlements.canUseLayeredHeroEffects || !onChangeDecorIntensity}
              onChange={(e) =>
                onChangeDecorIntensity?.(e.target.value as 'minimal' | 'balanced' | 'grand')
              }
              className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs bg-[#FAF7F2] disabled:opacity-60"
            >
              <option value="minimal">Minimal (Clean Surface)</option>
              <option value="balanced">Balanced (Signature)</option>
              <option value="grand">Grand Heritage Layering</option>
            </select>
          </div>

          {/* Rajsi+ Photo Placement */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
              <span>Photo Placement</span>
              <span className="text-[#782F40]">
                {entitlements.canUseAdvancedDecorPositioning ? 'Included' : 'Rajsi+'}
              </span>
            </div>
            <select
              value={heroPhotoPlacement}
              disabled={!entitlements.canUseAdvancedDecorPositioning || !onChangePhotoPlacement}
              onChange={(e) =>
                onChangePhotoPlacement?.(
                  e.target.value as 'auto' | 'top' | 'left' | 'right' | 'background'
                )
              }
              className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs bg-[#FAF7F2] disabled:opacity-60"
            >
              <option value="auto">Design Default</option>
              <option value="top">Portrait Above Names</option>
              <option value="left">Split Portrait Left</option>
              <option value="right">Split Portrait Right</option>
              <option value="background">Full-Bleed Backdrop</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
