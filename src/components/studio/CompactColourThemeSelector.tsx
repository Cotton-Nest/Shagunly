import React, { useState } from 'react';
import { Palette, Check, ChevronDown, ChevronUp, Info, Sparkles } from 'lucide-react';
import type { WebsiteThemeExtendedSpec } from '../../data/websiteThemes';
import type { WebsiteDesignPresetSpec } from '../../data/websiteDesignPresets';
import { isThemeCompatibleWithPreset } from '../../utils/designThemeCompatibility';

export interface CompactColourThemeSelectorProps {
  themes: WebsiteThemeExtendedSpec[];
  selectedThemeId: string;
  activeDesignPreset: WebsiteDesignPresetSpec;
  hostTierOrder: number;
  canUseExclusiveShahiThemes?: boolean;
  onSelectTheme: (theme: WebsiteThemeExtendedSpec) => void;
  onUseRecommendedTheme?: () => void;
  recommendedThemeName?: string;
  isUsingRecommendedTheme?: boolean;
  compactHeaderNote?: string;
}

const TIER_SHORT_LABELS: Record<number, string> = {
  0: 'Included',
  1: 'Samriddhi+',
  2: 'Saubhagya+',
  3: 'Utsav+',
  4: 'Maharaja+',
  5: 'Rajsi+',
  6: 'Shahi',
};

export const CompactColourThemeSelector: React.FC<CompactColourThemeSelectorProps> = ({
  themes,
  selectedThemeId,
  activeDesignPreset,
  hostTierOrder,
  canUseExclusiveShahiThemes = false,
  onSelectTheme,
  onUseRecommendedTheme,
  recommendedThemeName,
  isUsingRecommendedTheme = false,
  compactHeaderNote,
}) => {
  const [showAllNames, setShowAllNames] = useState(false);

  const activeTheme =
    themes.find((t) => t.id === selectedThemeId) || themes[0];

  const getThemeUnlocked = (theme: WebsiteThemeExtendedSpec): boolean => {
    const minTier = theme.minTierOrder ?? 0;
    if (theme.tierCategory === 'exclusive' || minTier >= 6) {
      return canUseExclusiveShahiThemes || hostTierOrder >= 6;
    }
    return hostTierOrder >= minTier;
  };

  const activeUnlocked = activeTheme ? getThemeUnlocked(activeTheme) : true;
  const activeTierTag = activeTheme
    ? activeUnlocked
      ? 'Included'
      : TIER_SHORT_LABELS[activeTheme.minTierOrder ?? 0] || 'Premium'
    : 'Included';

  return (
    <div
      data-testid="compact-colour-theme-selector"
      className="rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] p-3 space-y-2.5"
    >
      {/* Header Row: Selected Theme Name + Use Recommended Theme + Expand Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Palette className="w-3.5 h-3.5 text-[#782F40] shrink-0" />
          <span className="text-xs font-bold text-[#262626] whitespace-nowrap">
            Colour Theme:
          </span>
          {activeTheme && (
            <span
              data-testid="selected-colour-theme-name"
              className="text-xs font-bold text-[#782F40] truncate"
            >
              {activeTheme.name}
            </span>
          )}
          <span className="text-[11px] text-[#262626]/65 whitespace-nowrap">
            · {activeTierTag}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onUseRecommendedTheme && (
            <button
              type="button"
              onClick={onUseRecommendedTheme}
              disabled={isUsingRecommendedTheme}
              data-testid="use-recommended-theme-btn"
              title={
                recommendedThemeName
                  ? `Apply recommended theme: ${recommendedThemeName}`
                  : 'Apply recommended theme for selected design'
              }
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                isUsingRecommendedTheme
                  ? 'border-[#E4D5C3] bg-white/70 text-[#262626]/55 cursor-default'
                  : 'border-[#782F40]/35 bg-white text-[#782F40] hover:bg-[#782F40]/5 cursor-pointer'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>
                {isUsingRecommendedTheme ? 'Recommended Theme Active' : 'Use Recommended Theme'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAllNames((prev) => !prev)}
            data-testid="toggle-all-theme-names-btn"
            className="text-[11px] font-semibold text-[#782F40] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{showAllNames ? 'Compact Swatches' : `All ${themes.length} Names`}</span>
            {showAllNames ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Swatches Strip or Expanded Named Palette Grid */}
      {!showAllNames ? (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="radiogroup"
          aria-label="Colour Themes"
        >
          {themes.map((theme) => {
            const isSelected = theme.id === selectedThemeId;
            const compatible = isThemeCompatibleWithPreset(activeDesignPreset, theme);
            const unlocked = getThemeUnlocked(theme);

            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-testid={`theme-swatch-${theme.id}`}
                data-compatible={compatible ? 'true' : 'false'}
                onClick={() => onSelectTheme(theme)}
                title={`${theme.name} · ${
                  unlocked
                    ? 'Included'
                    : TIER_SHORT_LABELS[theme.minTierOrder ?? 0] || 'Premium'
                }${!compatible ? ' · Requires compatible layout' : ''}`}
                className={`group relative w-7 h-7 rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
                  isSelected
                    ? 'border-[#782F40] ring-2 ring-[#782F40]/45 scale-105 shadow-xs'
                    : compatible
                    ? 'border-[#D9C7B2] hover:border-[#782F40]/70 hover:scale-105'
                    : 'border-dashed border-[#D9C7B2] opacity-55 hover:opacity-90'
                }`}
                style={{ backgroundColor: theme.canvasBg }}
              >
                <span className="w-4 h-4 rounded-full overflow-hidden flex border border-black/15">
                  <span
                    className="w-1/2 h-full"
                    style={{ backgroundColor: theme.primaryColor }}
                  />
                  <span
                    className="w-1/2 h-full"
                    style={{ backgroundColor: theme.accentColor }}
                  />
                </span>
                {isSelected && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#782F40] text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-1">
          {themes.map((theme) => {
            const isSelected = theme.id === selectedThemeId;
            const compatible = isThemeCompatibleWithPreset(activeDesignPreset, theme);
            const unlocked = getThemeUnlocked(theme);

            return (
              <button
                key={theme.id}
                type="button"
                data-testid={`theme-swatch-${theme.id}`}
                data-compatible={compatible ? 'true' : 'false'}
                onClick={() => onSelectTheme(theme)}
                className={`p-2 rounded-lg border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'border-[#782F40] ring-2 ring-[#782F40]/30'
                    : compatible
                    ? 'border-[#E4D5C3] hover:border-[#782F40]/60'
                    : 'border-dashed border-[#D9C7B2] opacity-70 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: theme.canvasBg,
                  color: theme.textColor,
                }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate">{theme.name}</div>
                  <div className="text-[10px] opacity-75 truncate">
                    {!compatible
                      ? theme.isDarkTheme
                        ? 'Dark design theme'
                        : 'Light design theme'
                      : unlocked
                      ? 'Included'
                      : TIER_SHORT_LABELS[theme.minTierOrder ?? 0] || 'Premium'}
                  </div>
                </div>
                <span className="w-4 h-4 rounded-full overflow-hidden flex border border-black/15 shrink-0">
                  <span
                    className="w-1/2 h-full"
                    style={{ backgroundColor: theme.primaryColor }}
                  />
                  <span
                    className="w-1/2 h-full"
                    style={{ backgroundColor: theme.accentColor }}
                  />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Subtle compatibility & independence helper line */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-[#262626]/65">
        <span className="inline-flex items-center gap-1 truncate">
          <Info className="w-3 h-3 text-[#B89A5E] shrink-0" />
          <span className="truncate">
            {compactHeaderNote ||
              'Changing colour theme updates palette only and keeps your selected website design.'}
          </span>
        </span>
      </div>
    </div>
  );
};
