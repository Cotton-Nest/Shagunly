import React from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import { BRAND_CONFIG } from '../config/brandConfig';
import { SHAGUNLY_IMAGES, formatInr } from '../data/shagunlyData';
import { OptimizedPicture } from './OptimizedPicture';
import { ShagunShriCircularLogo } from './ShagunShriLogo';

interface HeroProps {
  onCreatePage: () => void;
  onExploreDemo: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onCreatePage, onExploreDemo }) => {
  return (
    <section className="relative overflow-hidden bg-[#FAF7F2] border-b border-[#E4D5C3] py-12 sm:py-16 lg:py-22">
      {/* Subtle architectural botanical motif in corner */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 opacity-15"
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: ShagunShri Brand Identity & Editorial Value Proposition */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex items-center gap-5">
              <ShagunShriCircularLogo
                variant="light"
                className="w-22 h-22 sm:w-26 sm:h-26 shrink-0 rounded-full ring-1 ring-[#9C6A2C]/30 shadow-xs"
              />
              <div className="space-y-1.5">
                <div className="text-xs sm:text-sm font-semibold text-[#782F40]">
                  Indian Wedding Gift Registry &amp; Dream Wishlist Platform
                </div>
                <div className="text-xs text-[#262626]/75">
                  Royal Maroon &amp; Muted Gold · Culturally Rooted Indian Wedding Celebrations
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h1
                className="font-serif-luxury text-5xl sm:text-6xl lg:text-[64px] font-semibold text-[#782F40] leading-[1.06] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                {BRAND_CONFIG.brandName}
              </h1>

              <p className="shagunshri-tagline-fade font-serif-luxury font-semibold italic text-[26px] sm:text-[32px] text-[#9C6A2C] tracking-[0.025em] leading-snug">
                {BRAND_CONFIG.officialTagline}
              </p>
            </div>

            <p className="text-base sm:text-lg text-[#262626]/85 leading-relaxed max-w-xl">
              {BRAND_CONFIG.heroSupportingDescription}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onCreatePage}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Create Your Wedding Page</span>
                <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
              </button>

              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-white hover:bg-[#E4D5C3]/25 text-[#262626] border border-[#E4D5C3] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Explore Demo Wedding</span>
              </button>
            </div>

            {/* Quiet Unboxed Metadata Highlights (Zero-Pill Discipline) */}
            <div className="pt-4 border-t border-[#E4D5C3] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#262626]/70">
              <span>Free wedding website creation</span>
              <span aria-hidden="true">·</span>
              <span>Transparent 3% guest service fee</span>
              <span aria-hidden="true">·</span>
              <span>100% intended gift allocation to couple</span>
            </div>
          </div>

          {/* Right Column: Editorial Visual Carrier + Live Demo Snapshot */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div className="relative rounded-2xl overflow-hidden border border-[#E4D5C3] bg-white h-full min-h-[340px] sm:min-h-[420px] flex flex-col justify-end">
              <OptimizedPicture
                src={SHAGUNLY_IMAGES.heroWedding}
                alt="Aarav and Ananya luxury Indian palace courtyard wedding celebration on ShagunShri"
                className="absolute inset-0 w-full h-full object-cover"
                loading="eager"
                fetchPriority="high"
              />
              {/* Measured Contrast Scrim for Legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

              <div className="relative z-10 p-6 sm:p-8 text-[#FAF7F2] space-y-4">
                <div className="flex items-center justify-between gap-4 text-xs text-[#E4D5C3]">
                  <span>Featured ShagunShri Celebration · Udaipur, Rajasthan</span>
                  <span className="tabular-nums">14 Feb 2027</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="font-serif-luxury font-medium italic text-lg text-[#B89A5E]">
                      “{BRAND_CONFIG.officialTagline}”
                    </p>
                    <h2 className="font-serif-luxury text-2xl sm:text-3xl font-semibold text-white mt-0.5">
                      Aarav &amp; Ananya’s Dream Wishlist
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={onExploreDemo}
                    className="self-start sm:self-end px-4 py-2 rounded-lg bg-[#FAF7F2]/95 hover:bg-white text-[#782F40] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Open Live Demo →
                  </button>
                </div>

                {/* Live Progress Bar inside Hero Preview */}
                <div className="pt-3 border-t border-white/20 flex items-center justify-between text-xs text-[#FAF7F2]/90 tabular-nums">
                  <div className="flex items-center gap-2">
                    <Heart className="w-3.5 h-3.5 text-[#B89A5E]" />
                    <span>First Home &amp; Honeymoon Milestones</span>
                  </div>
                  <span className="font-semibold text-[#E4D5C3]">
                    ₹{formatInr(495000)} of ₹{formatInr(685000)} blessed (72%)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Architectural Value Strip Below Hero Split */}
        <div className="mt-12 pt-8 border-t border-[#E4D5C3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-[#782F40] font-semibold">01. Personalised Wedding Website</div>
            <p className="text-sm text-[#262626]/75 mt-1 leading-relaxed">
              Share your love story, multi-day celebration itinerary, and dress codes in one timeless ShagunShri link.
            </p>
          </div>
          <div>
            <div className="text-xs text-[#782F40] font-semibold">02. Dream Wishlist Milestones</div>
            <p className="text-sm text-[#262626]/75 mt-1 leading-relaxed">
              Replace duplicate physical gifts with meaningful contributions toward your home, honeymoon, or passions.
            </p>
          </div>
          <div>
            <div className="text-xs text-[#782F40] font-semibold">03. Auspicious Shagun Amounts</div>
            <p className="text-sm text-[#262626]/75 mt-1 leading-relaxed">
              Guests choose traditional shagun presets like ₹501, ₹1,001, ₹2,101, or ₹5,001 paired with a personal blessing note.
            </p>
          </div>
          <div>
            <div className="text-xs text-[#782F40] font-semibold">04. Transparent 3% Service Fee</div>
            <p className="text-sm text-[#262626]/75 mt-1 leading-relaxed">
              Free for couples. The 3% platform service fee is shown separately to guests so couples receive their full gift.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
