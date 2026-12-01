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
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-[#782F40]">
                <span>{BRAND_CONFIG.brandName}</span>
                <span className="text-[#B89A5E]">—</span>
                <span className="shagunshri-tagline-fade font-serif-luxury italic text-base sm:text-lg text-[#9C6A2C]">
                  {BRAND_CONFIG.officialTagline}
                </span>
              </div>

              <h1
                className="font-serif-luxury text-4xl sm:text-5xl lg:text-[58px] font-semibold text-[#782F40] leading-[1.06] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Every Celebration Deserves Its Own Website.
              </h1>

              <p className="font-serif-luxury font-semibold italic text-lg sm:text-xl text-[#9C6A2C] tracking-[0.015em] leading-snug">
                Design Your Celebration. Tell Your Story. Share Your Happiness.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-[#262626]">
                <span className="text-[#782F40]">Free to Design. Pay to Publish.</span>
                <span className="text-[#B89A5E]">·</span>
                <span className="text-emerald-800">0% ShagunShri Gift Commission</span>
              </div>
            </div>

            <p className="text-base sm:text-lg text-[#262626]/85 leading-relaxed max-w-xl">
              Create a beautiful, personalised celebration website with stunning templates and effortless visual editing. Share your story, invite your guests and celebrate your way.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onCreatePage}
                data-testid="hero-start-designing-btn"
                className="shagun-liquid-sheen-target inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(120,47,64,0.5)] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Start Designing for Free</span>
                <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
              </button>

              <button
                type="button"
                onClick={onExploreDemo}
                data-testid="hero-explore-website-designs-btn"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-white/90 hover:bg-[#FAF7F2] text-[#782F40] border border-[#782F40]/40 text-sm font-semibold transition-all duration-300 hover:border-[#782F40] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Explore Website Designs</span>
              </button>

              {onExplorePricing && (
                <button
                  type="button"
                  onClick={onExplorePricing}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-white/90 hover:bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] text-sm font-semibold transition-all duration-300 hover:border-[#B89A5E] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Pricing &amp; Plans (From ₹499)</span>
                </button>
              )}
            </div>

            {/* Optional Integrated Modules Strip (Section 21) */}
            <div className="pt-3 border-t border-[#E4D5C3] space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                Optional Integrated Celebration Features (Enable Only What You Need)
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#262626]/80 font-medium">
                <span>Digital Invitations</span>
                <span aria-hidden="true">·</span>
                <span>Guest Management</span>
                <span aria-hidden="true">·</span>
                <span>RSVP</span>
                <span aria-hidden="true">·</span>
                <span>Gift Wishlist</span>
                <span aria-hidden="true">·</span>
                <span>Digital Shagun (0% Commission)</span>
                <span aria-hidden="true">·</span>
                <span>Memories Book</span>
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Visual Carrier + Live Demo Snapshot */}
          <div className="lg:col-span-6 flex flex-col justify-between shagun-anim-liquid-silk shagun-stagger-2">
            <div className="group shagun-liquid-sheen-target relative rounded-2xl overflow-hidden border border-[#D5C3AA] bg-white h-full min-h-[360px] sm:min-h-[440px] flex flex-col justify-end shadow-[0_22px_48px_-20px_rgba(62,25,34,0.28)]">
              <OptimizedPicture
                src={SHAGUNLY_IMAGES.heroWedding}
                alt="Aarav and Ananya luxury Indian celebration website and visual design studio on ShagunShri"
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
                  <span>Quick Builder &amp; Canva-Inspired Creative Studio · 30 Hero Designs</span>
                  <span className="tabular-nums">14 Feb 2027</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="font-serif-luxury font-medium italic text-lg text-[#E4D5C3]">
                      “{BRAND_CONFIG.officialTagline}”
                    </p>
                    <h2 className="font-serif-luxury text-2xl sm:text-3xl font-semibold text-white mt-0.5">
                      Aarav &amp; Ananya’s Celebration Website
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={onExploreDemo}
                    className="self-start sm:self-end px-4 py-2.5 rounded-lg bg-[#FAF7F2]/95 hover:bg-white text-[#782F40] text-xs font-semibold transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                  >
                    Explore Website Designs →
                  </button>
                </div>

                {/* Live Progress Bar inside Hero Preview */}
                <div className="pt-3 border-t border-white/20 flex items-center justify-between text-xs text-[#FAF7F2]/90 tabular-nums">
                  <div className="flex items-center gap-2">
                    <Heart className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>23 Curated Themes · 30 Header Designs · Custom Blocks</span>
                  </div>
                  <span className="font-semibold text-[#E4D5C3]">
                    ₹{formatInr(508000)} optional Shagun · 0% Commission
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
              01. Quick Builder &amp; Creative Studio
            </div>
            <p className="text-sm text-[#262626]/75 mt-1.5 leading-relaxed">
              Launch in minutes with our guided 6-step Quick Builder or switch seamlessly to our Canva-inspired Creative Studio for custom blocks, layers, and inline text styling.
            </p>
          </div>
          <div className="shagun-anim-gentle-slide shagun-stagger-2">
            <div className="text-xs text-[#782F40] font-semibold">
              02. 23 Themes &amp; 30 Header Designs
            </div>
            <p className="text-sm text-[#262626]/75 mt-1.5 leading-relaxed">
              Personalise every detail across all 13 celebration occasions with curated heritage themes, 30 hero designs, 15 photo frames, and 25 decorative dividers.
            </p>
          </div>
          <div className="shagun-anim-gentle-slide shagun-stagger-3">
            <div className="text-xs text-[#782F40] font-semibold">
              03. Optional Integrated Modules
            </div>
            <p className="text-sm text-[#262626]/75 mt-1.5 leading-relaxed">
              Enable Digital Invitations, Guest Management, RSVP, Memories Book, Gift Wishlist, or Direct UPI Shagun (0% commission)—or publish a pure celebration website without gifting.
            </p>
          </div>
          <div className="shagun-anim-gentle-slide shagun-stagger-4">
            <div className="text-xs text-[#782F40] font-semibold">
              04. Free to Design. Pay to Publish.
            </div>
            <p className="text-sm text-[#262626]/75 mt-1.5 leading-relaxed">
              Design freely with Shubh (₹0 Free Preview), preview on mobile, tablet, and desktop, and choose from one-time memberships starting at ₹499 when ready to publish.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
