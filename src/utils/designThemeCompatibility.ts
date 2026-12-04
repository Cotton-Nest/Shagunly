import {
  ALL_WEBSITE_DESIGN_PRESETS,
  type WebsiteDesignPresetSpec,
} from '../data/websiteDesignPresets';
import {
  ALL_WEBSITE_THEMES,
  resolveWebsiteThemeSpec,
  type WebsiteThemeExtendedSpec,
} from '../data/websiteThemes';

export type DesignThemePolarity = 'dark-only' | 'light-only' | 'versatile';

const LIGHT_ONLY_EDITORIAL_PRESET_IDS = new Set<string>([
  'modern-minimal-design',
  'pastel-story',
  'modern-editorial-design',
  'ivory-elegance',
  'luxury-magazine',
  'eternal-royalty-design',
  'modern-editorial-luxe',
  'vintage-postcard',
  'celebration-journal',
  'floral-watercolour',
  'editorial-collage',
  'pearl-invitation',
]);

export function getDesignThemePolarity(
  preset: Pick<WebsiteDesignPresetSpec, 'id' | 'navStyle' | 'palette' | 'compositionType'>
): DesignThemePolarity {
  if (Boolean(preset.palette?.isDarkTheme) || preset.navStyle === 'dark-velvet') {
    return 'dark-only';
  }
  if (
    preset.compositionType === 'minimal-typography' ||
    LIGHT_ONLY_EDITORIAL_PRESET_IDS.has(preset.id)
  ) {
    return 'light-only';
  }
  return 'versatile';
}

export interface DesignThemeCompatibilityResult {
  compatible: boolean;
  reason?: string;
  recommendedCompatibleTheme: WebsiteThemeExtendedSpec;
  recommendedCompatibleDesign: WebsiteDesignPresetSpec;
}

export function evaluateDesignThemeCompatibility(
  preset: WebsiteDesignPresetSpec,
  theme: Pick<WebsiteThemeExtendedSpec, 'id' | 'name' | 'isDarkTheme'>
): DesignThemeCompatibilityResult {
  const polarity = getDesignThemePolarity(preset);
  const themeIsDark = Boolean(theme.isDarkTheme);

  const presetRecommendedTheme = resolveWebsiteThemeSpec(
    preset.recommendedThemeId,
    ALL_WEBSITE_THEMES
  );

  // Pick a guaranteed polarity-matched fallback theme for the design
  const fallbackTheme =
    polarity === 'dark-only' && !presetRecommendedTheme.isDarkTheme
      ? ALL_WEBSITE_THEMES.find((t) => t.isDarkTheme) || presetRecommendedTheme
      : polarity === 'light-only' && presetRecommendedTheme.isDarkTheme
      ? ALL_WEBSITE_THEMES.find((t) => !t.isDarkTheme) || presetRecommendedTheme
      : presetRecommendedTheme;

  // Pick a guaranteed polarity-matched fallback design for the chosen theme
  const fallbackDesign =
    themeIsDark
      ? ALL_WEBSITE_DESIGN_PRESETS.find((p) => getDesignThemePolarity(p) === 'dark-only') ||
        ALL_WEBSITE_DESIGN_PRESETS.find((p) => getDesignThemePolarity(p) === 'versatile') ||
        ALL_WEBSITE_DESIGN_PRESETS[0]
      : ALL_WEBSITE_DESIGN_PRESETS.find((p) => getDesignThemePolarity(p) !== 'dark-only') ||
        ALL_WEBSITE_DESIGN_PRESETS[0];

  if (polarity === 'dark-only' && !themeIsDark) {
    return {
      compatible: false,
      reason: `"${preset.name}" uses a midnight velvet dark backdrop crafted specifically for deep evening colour palettes. Your active "${theme.name}" theme is a daylight palette and won't preserve contrast on this design.`,
      recommendedCompatibleTheme: fallbackTheme,
      recommendedCompatibleDesign: fallbackDesign,
    };
  }

  if (polarity === 'light-only' && themeIsDark) {
    return {
      compatible: false,
      reason: `"${preset.name}" features a bright editorial paper layout calibrated for daylight colour palettes rather than a dark evening canvas like "${theme.name}".`,
      recommendedCompatibleTheme: fallbackTheme,
      recommendedCompatibleDesign: fallbackDesign,
    };
  }

  return {
    compatible: true,
    recommendedCompatibleTheme: fallbackTheme,
    recommendedCompatibleDesign: fallbackDesign,
  };
}

export function isThemeCompatibleWithPreset(
  preset: WebsiteDesignPresetSpec,
  theme: Pick<WebsiteThemeExtendedSpec, 'id' | 'name' | 'isDarkTheme'>
): boolean {
  return evaluateDesignThemeCompatibility(preset, theme).compatible;
}
