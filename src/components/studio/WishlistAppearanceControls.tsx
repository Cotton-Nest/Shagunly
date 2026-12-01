import React from 'react';
import { Eye, EyeOff, Image as ImageIcon, LayoutGrid, Sparkles, Type } from 'lucide-react';
import type {
  WishlistAppearanceConfig,
  WishlistHeadingPreset,
  WishlistVisualStyleId,
} from '../../data/shagunlyData';
import {
  WISHLIST_HEADING_PRESETS,
  WISHLIST_VISUAL_STYLES,
  normalizeWishlistAppearanceConfig,
} from '../../utils/websiteStudioEngine';

interface WishlistAppearanceControlsProps {
  value?: Partial<WishlistAppearanceConfig> | null;
  onChange: (next: WishlistAppearanceConfig) => void;
  hideTargetAmountsPrivacy?: boolean;
  onToggleHideTargetAmountsPrivacy?: (hide: boolean) => void;
}

export const WishlistAppearanceControls: React.FC<
  WishlistAppearanceControlsProps
> = ({
  value,
  onChange,
  hideTargetAmountsPrivacy = false,
  onToggleHideTargetAmountsPrivacy,
}) => {
  const current = normalizeWishlistAppearanceConfig(value);

  const update = (patch: Partial<WishlistAppearanceConfig>) => {
    onChange(
      normalizeWishlistAppearanceConfig({
        ...current,
        ...patch,
      })
    );
  };

  return (
    <div
      className="rounded-2xl border border-[#B89A5E]/30 bg-[#FAF7F2] p-4 space-y-4"
      data-testid="wishlist-appearance-controls"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 pb-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#782F40] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#B89A5E]" />
            Premium Wishlist Appearance
          </p>
          <p className="text-xs text-stone-600 mt-0.5">
            Present your gift wishlist as a graceful, minimal editorial collection.
          </p>
        </div>
      </div>

      {/* 1. Wishlist Visual Style */}
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-700 mb-2">
          1. Wishlist Collection Style
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {WISHLIST_VISUAL_STYLES.map((styleOpt) => {
            const isSelected = current.style === styleOpt.id;
            return (
              <button
                key={styleOpt.id}
                type="button"
                onClick={() =>
                  update({
                    style: styleOpt.id as WishlistVisualStyleId,
                    showTargetAmountOnCards:
                      styleOpt.id === 'minimal'
                        ? false
                        : current.showTargetAmountOnCards,
                  })
                }
                className={`text-left rounded-xl border p-3 transition cursor-pointer ${
                  isSelected
                    ? 'border-[#782F40] bg-white ring-1 ring-[#782F40]/20 shadow-xs'
                    : 'border-stone-200/90 bg-white/70 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="text-xs font-bold text-stone-900">
                    {styleOpt.label}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#782F40]">
                    {styleOpt.badge}
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 leading-snug">
                  {styleOpt.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Wishlist Heading Options & Supporting Message */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-700 mb-1.5 flex items-center gap-1">
            <Type className="w-3.5 h-3.5 text-[#782F40]" />
            Section Heading
          </label>
          <select
            value={current.headingPreset}
            onChange={(e) =>
              update({
                headingPreset: e.target.value as WishlistHeadingPreset,
              })
            }
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-800 focus:border-[#782F40] focus:outline-none"
          >
            {WISHLIST_HEADING_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          {current.headingPreset === 'custom' && (
            <input
              type="text"
              value={current.customHeading || ''}
              onChange={(e) => update({ customHeading: e.target.value })}
              placeholder="Enter custom wishlist heading..."
              maxLength={80}
              className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 focus:border-[#782F40] focus:outline-none"
            />
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
              Supporting Message
            </label>
            <button
              type="button"
              onClick={() =>
                update({
                  showSupportingMessage: !current.showSupportingMessage,
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#782F40] hover:underline cursor-pointer"
            >
              {current.showSupportingMessage ? (
                <>
                  <Eye className="w-3 h-3" /> Visible
                </>
              ) : (
                <>
                  <EyeOff className="w-3 h-3" /> Hidden
                </>
              )}
            </button>
          </div>
          <input
            type="text"
            value={current.supportingMessage || ''}
            disabled={!current.showSupportingMessage}
            onChange={(e) => update({ supportingMessage: e.target.value })}
            placeholder="Your presence is our greatest gift."
            maxLength={140}
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 disabled:bg-stone-100 disabled:text-stone-400 focus:border-[#782F40] focus:outline-none"
          />
        </div>
      </div>

      {/* 3. Card Details: Target Amount Toggle, Image Aspect Ratio, Button Label & Initial Visible Items */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        <div className="rounded-xl border border-stone-200/90 bg-white p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-stone-800">
              Target Amount on Card
            </span>
            <input
              type="checkbox"
              checked={
                current.style !== 'minimal' &&
                current.showTargetAmountOnCards &&
                !hideTargetAmountsPrivacy
              }
              disabled={current.style === 'minimal'}
              onChange={(e) => {
                const nextChecked = e.target.checked;
                update({ showTargetAmountOnCards: nextChecked });
                if (nextChecked && hideTargetAmountsPrivacy && onToggleHideTargetAmountsPrivacy) {
                  onToggleHideTargetAmountsPrivacy(false);
                }
              }}
              className="h-4 w-4 rounded accent-[#782F40] cursor-pointer"
            />
          </div>
          <p className="text-[10px] text-stone-500 mt-1">
            {current.style === 'minimal'
              ? 'Hidden in Minimal Collection style'
              : 'Display subtle target amount on main cards'}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-2.5">
          <label className="block text-[11px] font-bold text-stone-800 mb-1 flex items-center gap-1">
            <ImageIcon className="w-3 h-3 text-[#782F40]" />
            Card Image Style
          </label>
          <select
            value={current.cardImageAspectRatio}
            onChange={(e) =>
              update({
                cardImageAspectRatio: e.target.value as '4:3' | '1:1' | '3:4',
              })
            }
            className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs font-medium text-stone-800 focus:border-[#782F40] focus:outline-none"
          >
            <option value="4:3">Classic Landscape (4:3)</option>
            <option value="1:1">Balanced Square (1:1)</option>
            <option value="3:4">Editorial Portrait (3:4)</option>
          </select>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-2.5">
          <label className="block text-[11px] font-bold text-stone-800 mb-1">
            Button Label
          </label>
          <input
            type="text"
            value={current.viewWishButtonLabel}
            onChange={(e) => update({ viewWishButtonLabel: e.target.value })}
            placeholder="View Wish"
            maxLength={28}
            className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-800 focus:border-[#782F40] focus:outline-none"
          />
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-2.5">
          <label className="block text-[11px] font-bold text-stone-800 mb-1 flex items-center gap-1">
            <LayoutGrid className="w-3 h-3 text-[#782F40]" />
            Initial Visible Items
          </label>
          <select
            value={current.initialVisibleCount}
            onChange={(e) =>
              update({ initialVisibleCount: Number(e.target.value) || 4 })
            }
            className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs font-medium text-stone-800 focus:border-[#782F40] focus:outline-none"
          >
            <option value={4}>4 wishes (Recommended)</option>
            <option value={6}>6 wishes</option>
            <option value={8}>8 wishes</option>
            <option value={12}>12 wishes</option>
          </select>
        </div>
      </div>
    </div>
  );
};
