import React from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import { BRAND_CONFIG } from '../config/brandConfig';
import { SHAGUNLY_IMAGES, formatInr } from '../data/shagunlyData';
import { OptimizedPicture } from './OptimizedPicture';
import { ShagunShriCircularLogo } from './ShagunShriLogo';
import { LiquidAmbientCanvas } from './LiquidBackdrop';

interface HeroProps {
  onCreatePage: () => void;
  onExploreDemo: () => void;
  onExplorePricing?: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  onCreatePage,
  onExploreDemo,
  onExplorePricing,
}) => {
  return (
    <section className="relative overflow-hidden bg-[#FAF7F2] border-b border-[#E4D5C3] py-12 sm:py-16 lg:py-22">
      {/* Morphing Organic Liquid Silk & Champagne Gold Canvas */}
      <LiquidAmbientCanvas
        primaryColor="#782F40"
        accentColor="#C9A25D"
        secondaryColor="#E4D5C3"
        intensity="editorial"
      />

      {/* Subtle architectural botanical motif in corner */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 opacity-18 shagun-anim-floating-elements"
        aria-hidden="true"
      >
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="100" cy="100" r="88" stroke="#B89A5E" strokeWidth="1" strokeDasharray="4 4" />
          <circle cx="100" cy="100" r="68" stroke="#782F40" strokeWidth="0.75" />
          <path
            d="M100 12C112 45 155 88 188 100C155 112 112 155 100 188C88 155 45 112 12 100C45 88 88 45 100 12Z"
            stroke="#B89A5E"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: ShagunShri Brand Identity & V2.0 Positioning */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6 shagun-anim-liquid-silk">
            <div className="flex items-center gap-5">
              <div className="relative shrink-0">
                <span
                  aria-hidden="true"
                  className="shagun-liquid-ripple-ring pointer-events-none absolute inset-0 rounded-full border border-[#B89A5E]/60"
                />
                <ShagunShriCircularLogo
                  variant="light"
                  className="relative z-10 w-22 h-22 sm:w-25 sm:h-25 rounded-full ring-1 ring-[#9C6A2C]/35 shadow-sm"
                />
              </div>
              <div className="space-y-1">
                <div className="text-xs sm:text-sm font-semibold text-[#782F40]">
                  {BRAND_CONFIG.primaryPositioning}
                </div>
                <div className="text-xs font-medium text-[#9C6A2C]">
                  {BRAND_CONFIG.marketingHeadline} · {BRAND_CONFIG.coreMarketingMessage}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h1
                className="font-serif-luxury text-5xl sm:text-6xl lg:text-[66px] font-semibold text-[#782F40] leading-[1.04] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                {BRAND_CONFIG.brandName}
              </h1>

              <p className="shagunshri-tagline-fade font-serif-luxury font-semibold italic text-[24px] sm:text-[30px] text-[#9C6A2C] tracking-[0.025em] leading-snug">
                {BRAND_CONFIG.officialTagline}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-2 text-sm sm:text-base font-semibold text-[#262626]">
                <span className="text-[#782F40]">{BRAND_CONFIG.marketingHeadline}</span>
                <span className="text-[#B89A5E]">·</span>
                <span className="text-emerald-800">{BRAND_CONFIG.coreMarketingMessage}</span>
              </div>
            </div>

            <p className="text-base sm:text-lg text-[#262626]/85 leading-relaxed max-w-xl">
              {BRAND_CONFIG.heroSupportingDescription}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onCreatePage}
                className="shagun-liquid-sheen-target inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(120,47,64,0.5)] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Start Designing for Free</span>
                <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
              </button>

              {onExplorePricing && (
                <button
                  type="button"
                  onClick={onExplorePricing}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-white/90 hover:bg-[#FAF7F2] text-[#782F40] border border-[#782F40]/40 text-sm font-semibold transition-all duration-300 hover:border-[#782F40] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Pricing &amp; Plans (From ₹499)</span>
                </button>
              )}

              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-white/90 hover:bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] text-sm font-semibold transition-all duration-300 hover:border-[#B89A5E] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Explore Live Demo</span>
              </button>
            </div>

            {/* Quiet Unboxed Metadata Highlights (Zero-Pill Discipline) */}
            <div className="pt-4 border-t border-[#E4D5C3] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#262626]/75 font-medium">
              <span>Free to Design · Pay to Publish</span>
              <span aria-hidden="true">·</span>
              <span>0% ShagunShri Gift Commission</span>
              <span aria-hidden="true">·</span>
              <span>No Monthly Subscription</span>
              <span aria-hidden="true">·</span>
              <span>13 Celebration Categories</span>
            </div>
          </div>

          {/* Right Column: Editorial Visual Carrier + Live Demo Snapshot */}
          <div className="lg:col-span-6 flex flex-col justify-between shagun-anim-liquid-silk shagun-stagger-2">
            <div className="group shagun-liquid-sheen-target relative rounded-2xl overflow-hidden border border-[#D5C3AA] bg-white h-full min-h-[360px] sm:min-h-[440px] flex flex-col justify-end shadow-[0_22px_48px_-20px_rgba(62,25,34,0.28)]">
              <OptimizedPicture
                src={SHAGUNLY_IMAGES.heroWedding}
                alt="Aarav and Ananya luxury Indian celebration website and direct UPI wishlist on ShagunShri"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                loading="eager"
                fetchPriority="high"
              />
              {/* Measured Contrast Scrim for Crisp Text Legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#190B0E]/90 via-[#190B0E]/38 to-transparent" />

              {/* Subtle Top Gold Foil Accent Frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-xl border border-[#E4D5C3]/30"
              />

              <div className="relative z-10 p-6 sm:p-8 text-[#FAF7F2] space-y-4">
                <div className="flex items-center justify-between gap-4 text-xs text-[#E4D5C3]">
                  <span>Featured Celebration · Direct UPI (0% Commission)</span>
                  <span className="tabular-nums">14 Feb 2027</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="font-serif-luxury font-medium italic text-lg text-[#E4D5C3]">
                      “{BRAND_CONFIG.officialTagline}”
                    </p>
                    <h2 className="font-serif-luxury text-2xl sm:text-3xl font-semibold text-white mt-0.5">
                      Aarav &amp; Ananya’s Gift Wishlist
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={onExploreDemo}
                    className="self-start sm:self-end px-4 py-2.5 rounded-lg bg-[#FAF7F2]/95 hover:bg-white text-[#782F40] text-xs font-semibold transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                  >
                    Open Live Demo →
                  </button>
                </div>

                {/* Live Progress Bar inside Hero Preview */}
                <div className="pt-3 border-t border-white/20 flex items-center justify-between text-xs text-[#FAF7F2]/90 tabular-nums">
                  <div className="flex items-center gap-2">
                    <Heart className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Confirmed Bahi-Khata Progress</span>
                  </div>
                  <span className="font-semibold text-[#E4D5C3]">
                    ₹{formatInr(508000)} confirmed · 100% Direct to Host
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Architectural Value Strip Below Hero Split */}
        <div className="mt-14 pt-8 border-t border-[#E4D5C3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="shagun-anim-gentle-slide shagun-stagger-1">
            <div className="text-xs text-[#782F40] font-semibold">
              01. Every Occasion. Every Celebration.
            </div>
            <p className="text-sm text-[#262626]/75 mt-1.5 leading-relaxed">
              Built for Weddings, Engagements, Griha Pravesh, Birthdays, Anniversaries, Baby Showers, Naming Ceremonies, and all 13 family milestones.
            </p>
          </div>
          <div className="shagun-anim-gentle-slide shagun-stagger-2">
            <div className="text-xs text-[#782F40] font-semibold">
              02. 100% Shagun. 0% Commission.
            </div>
            <p className="text-sm text-[#262626]/75 mt-1.5 leading-relaxed">
              Guests scan your direct UPI QR code to send Shagun or wishlist contributions straight to your account—with zero platform deduction.
            </p>
          </div>
          <div className="shagun-anim-gentle-slide shagun-stagger-3">
            <div className="text-xs text-[#782F40] font-semibold">
              03. Dedicated Gift Wishlist &amp; Bahi-Khata
            </div>
            <p className="text-sm text-[#262626]/75 mt-1.5 leading-relaxed">
              Curate meaningful wishlist items with full or partial UPI contributions, separating pending guest reports from confirmed Bahi-Khata receipts.
            </p>
          </div>
          <div className="shagun-anim-gentle-slide shagun-stagger-4">
            <div className="text-xs text-[#782F40] font-semibold">
              04. One-Time Memberships (Starts at ₹0)
            </div>
            <p className="text-sm text-[#262626]/75 mt-1.5 leading-relaxed">
              Start free with Shubh (₹0), and choose from 7 one-time memberships or flexible guest/event add-ons with no monthly subscription.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
