import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Lock, Palette, RotateCcw } from 'lucide-react';
import type { WebsiteThemeExtendedSpec } from '../../data/websiteThemes';
import type { WebsiteDesignPresetSpec } from '../../data/websiteDesignPresets';
import { isThemeCompatibleWithPreset } from '../../utils/designThemeCompatibility';

export interface CompactColourThemeSelectorProps {
  themes: WebsiteThemeExtendedSpec[];
  selectedThemeId: string;
  activeDesignPreset: WebsiteDesignPresetSpec;
  hostTierOrder: number;
  canUseExclusiveShahiThemes: boolean;
  onSelectTheme: (theme: WebsiteThemeExtendedSpec) => void;
  recommendedThemeName?: string;
  isUsingRecommendedTheme?: boolean;
  onUseRecommendedTheme?: () => void;
}

export const CompactColourThemeSelector: React.FC<CompactColourThemeSelectorProps> = ({
  themes,
  selectedThemeId,
  activeDesignPreset,
  hostTierOrder,
  canUseExclusiveShahiThemes,
  onSelectTheme,
  recommendedThemeName,
  isUsingRecommendedTheme = true,
  onUseRecommendedTheme,
}) => {
  const [showAllGrid, setShowAllGrid] = useState(false);
  const [mobileSwatchesExpanded, setMobileSwatchesExpanded] = useState(false);

  const selectedTheme =
    themes.find((t) => t.id === selectedThemeId) || themes[0];

  const isThemeUnlocked = (theme: WebsiteThemeExtendedSpec): boolean => {
    const isExclusive = theme.tierCategory === 'exclusive';
    return isExclusive
      ? canUseExclusiveShahiThemes
      : hostTierOrder >= theme.minTierOrder;
  };

  return (
    <div
      data-testid="compact-colour-theme-selector"
      className="rounded-xl border border-[#E4D5C3] bg-[#FAF7F2]/95 p-2.5 sm:p-3 space-y-2 shadow-2xs"
    >
      {/* Top Row: Selected Colour Theme Name + Recommended Reset + Mobile Expand / All 40 Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#782F40] shrink-0">
            <Palette className="w-3.5 h-3.5" />
            <span>Colour Theme:</span>
          </div>
          {selectedTheme && (
            <div
              data-testid="selected-colour-theme-badge"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white border border-[#E4D5C3] text-xs font-semibold text-[#262626] min-w-0 max-w-full"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${selectedTheme.primaryColor} 0%, ${selectedTheme.accentColor} 60%, ${selectedTheme.canvasBg} 100%)`,
                }}
              />
              <span className="truncate max-w-[130px] sm:max-w-none">{selectedTheme.name}</span>
              <span className="text-[10px] text-[#262626]/60 font-normal shrink-0 hidden min-[375px]:inline">
                ({isThemeUnlocked(selectedTheme) ? 'Included' : selectedTheme.tier})
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isUsingRecommendedTheme && onUseRecommendedTheme && (
            <button
              type="button"
              data-testid="use-recommended-theme-btn"
              onClick={onUseRecommendedTheme}
              title={
                recommendedThemeName
                  ? `Switch back to ${recommendedThemeName} (recommended for ${activeDesignPreset.name})`
                  : 'Use recommended theme for this design'
              }
              className="px-2 py-1 rounded-md bg-white hover:bg-[#782F40]/5 border border-[#E4D5C3] text-[11px] font-semibold text-[#782F40] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden xs:inline">Recommended</span>
            </button>
          )}

          {/* Mobile Expand/Collapse Swatches Button (<640px) */}
          <button
            type="button"
            data-testid="mobile-toggle-theme-swatches-btn"
            onClick={() => setMobileSwatchesExpanded((prev) => !prev)}
            className="sm:hidden px-2.5 py-1 rounded-md bg-white hover:bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] font-semibold text-[#782F40] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{mobileSwatchesExpanded ? 'Hide Palette' : `Themes (${themes.length})`}</span>
            {mobileSwatchesExpanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          <button
            type="button"
            data-testid="toggle-all-themes-drawer-btn"
            onClick={() => {
              setShowAllGrid((prev) => !prev);
              setMobileSwatchesExpanded(true);
            }}
            className="px-2 py-1 rounded-md bg-white hover:bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] font-semibold text-[#262626] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{showAllGrid ? 'Compact' : `All ${themes.length}`}</span>
            {showAllGrid ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* Swatch Strip (Collapsible on mobile <640px, always visible on sm+ tablet/desktop) */}
      {!showAllGrid ? (
        <div
          className={`${
            mobileSwatchesExpanded ? 'flex' : 'hidden sm:flex'
          } items-center gap-1.5 flex-wrap pt-0.5`}
          role="radiogroup"
          aria-label="Colour Themes"
        >
          {themes.map((theme) => {
            const isSelected = theme.id === selectedThemeId;
            const isCompatible = isThemeCompatibleWithPreset(activeDesignPreset, theme);
            const unlocked = isThemeUnlocked(theme);
            const isRecommended = theme.id === activeDesignPreset.recommendedThemeId;

            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-testid={`compact-theme-swatch-${theme.id}`}
                onClick={() => onSelectTheme(theme)}
                title={`${theme.name}${isRecommended ? ' (Recommended)' : ''}${
                  !isCompatible ? ' · Auto-pairs compatible design' : ''
                } · ${unlocked ? 'Included' : theme.tier}`}
                className={`group relative w-7 h-7 rounded-full p-0.5 transition-transform cursor-pointer shrink-0 ${
                  isSelected
                    ? 'ring-2 ring-[#782F40] scale-110 bg-white'
                    : isCompatible
                    ? 'hover:scale-105 bg-white/80 border border-[#E4D5C3]'
                    : 'opacity-45 hover:opacity-85 bg-white/50 border border-dashed border-[#262626]/30'
                }`}
              >
                <span
                  className="w-full h-full rounded-full block overflow-hidden relative border border-black/10"
                  style={{
                    background: `linear-gradient(135deg, ${theme.primaryColor} 0%, ${theme.primaryColor} 48%, ${theme.accentColor} 48%, ${theme.accentColor} 78%, ${theme.canvasBg} 78%, ${theme.canvasBg} 100%)`,
                  }}
                />
                {isSelected && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#782F40] text-white flex items-center justify-center shadow-2xs">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
                {!unlocked && !isSelected && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#262626]/85 text-[#FAF7F2] flex items-center justify-center">
                    <Lock className="w-2 h-2" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div
          className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1 max-h-52 overflow-y-auto pr-1"
          role="radiogroup"
          aria-label="All Colour Themes"
        >
          {themes.map((theme) => {
            const isSelected = theme.id === selectedThemeId;
            const isCompatible = isThemeCompatibleWithPreset(activeDesignPreset, theme);
            const unlocked = isThemeUnlocked(theme);
            const isRecommended = theme.id === activeDesignPreset.recommendedThemeId;

            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-testid={`compact-theme-card-${theme.id}`}
                onClick={() => onSelectTheme(theme)}
                className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2 min-w-0 ${
                  isSelected
                    ? 'border-[#782F40] bg-[#782F40]/8 ring-1 ring-[#782F40]'
                    : isCompatible
                    ? 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                    : 'border-dashed border-[#E4D5C3] bg-white/60 opacity-65 hover:opacity-95'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${theme.primaryColor} 0%, ${theme.accentColor} 60%, ${theme.canvasBg} 100%)`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#262626] truncate flex items-center gap-1">
                    <span className="truncate">{theme.name}</span>
                    {isRecommended && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#782F40] shrink-0"
                        title="Recommended for this design"
                      />
                    )}
                  </div>
                  <div className="text-[10px] text-[#262626]/60 truncate">
                    {!isCompatible
                      ? 'Switches design'
                      : unlocked
                      ? 'Included'
                      : theme.tier}
                  </div>
                </div>
                {isSelected ? (
                  <Check className="w-3.5 h-3.5 text-[#782F40] shrink-0" />
                ) : !unlocked ? (
                  <Lock className="w-3 h-3 text-[#782F40]/70 shrink-0" />
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
