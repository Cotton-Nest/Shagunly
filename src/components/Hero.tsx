import React from 'react';
import { ArrowRight } from 'lucide-react';
import { BRAND_CONFIG } from '../config/brandConfig';
import { SHAGUNLY_IMAGES } from '../data/shagunlyData';
import { OptimizedPicture } from './OptimizedPicture';
import { ShagunShriCircularLogo } from './ShagunShriLogo';
import { LiquidAmbientCanvas } from './LiquidBackdrop';

interface HeroProps {
  onCreatePage: () => void;
  onExploreDemo: () => void;
  onExplorePricing?: () => void;
}

/**
 * Delicate muted gold outline icons for the four-stage homepage journey.
 */
const JourneyWebsiteIcon: React.FC = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-7 h-7"
    aria-hidden="true"
  >
    <rect
      x="4.5"
      y="6.5"
      width="23"
      height="19"
      rx="2.5"
      stroke="#B89A5E"
      strokeWidth="1.35"
    />
    <path d="M4.5 11.5H27.5" stroke="#B89A5E" strokeWidth="1.2" />
    <path
      d="M11 20.5C11 17.5 13.2 15.5 16 15.5C18.8 15.5 21 17.5 21 20.5"
      stroke="#B89A5E"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <circle cx="8" cy="9" r="0.85" fill="#B89A5E" />
    <circle cx="11" cy="9" r="0.85" fill="#B89A5E" />
  </svg>
);

const JourneyWishlistIcon: React.FC = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-7 h-7"
    aria-hidden="true"
  >
    <rect
      x="6"
      y="12.5"
      width="20"
      height="13.5"
      rx="2"
      stroke="#B89A5E"
      strokeWidth="1.35"
    />
    <path
      d="M4.75 12.5H27.25C27.25 10.6 25.85 9.5 24.25 9.5H7.75C6.15 9.5 4.75 10.6 4.75 12.5Z"
      stroke="#B89A5E"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path d="M16 9.5V26" stroke="#B89A5E" strokeWidth="1.25" />
    <path
      d="M16 9.5C14.1 9.5 11.5 8.1 11.5 6.3C11.5 5 12.6 4.2 13.7 4.5C15 4.85 15.8 7 16 9.5Z"
      stroke="#B89A5E"
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <path
      d="M16 9.5C17.9 9.5 20.5 8.1 20.5 6.3C20.5 5 19.4 4.2 18.3 4.5C17 4.85 16.2 7 16 9.5Z"
      stroke="#B89A5E"
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
  </svg>
);

const JourneyShareIcon: React.FC = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-7 h-7"
    aria-hidden="true"
  >
    <path
      d="M5 12.5L16 5.5L27 12.5V24.5C27 25.6 26.1 26.5 25 26.5H7C5.9 26.5 5 25.6 5 24.5V12.5Z"
      stroke="#B89A5E"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path
      d="M5.5 13L16 19.5L26.5 13"
      stroke="#B89A5E"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16 14.5C15.1 13.3 13.4 13.4 13.1 14.8C12.85 16 14.2 17.15 16 18.4C17.8 17.15 19.15 16 18.9 14.8C18.6 13.4 16.9 13.3 16 14.5Z"
      stroke="#B89A5E"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Delicate heart-in-hand outline icon symbolising love, blessings, and thoughtful gifting.
 */
const JourneyHeartInHandIcon: React.FC = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-7 h-7"
    aria-hidden="true"
  >
    {/* Delicate heart resting gently above open palm */}
    <path
      d="M16 15.2C13.6 13.45 11.4 11.8 11.4 9.55C11.4 8.05 12.6 6.9 14.05 6.9C14.98 6.9 15.65 7.42 16 8.12C16.35 7.42 17.02 6.9 17.95 6.9C19.4 6.9 20.6 8.05 20.6 9.55C20.6 11.8 18.4 13.45 16 15.2Z"
      stroke="#B89A5E"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Gentle cupped hand outline */}
    <path
      d="M5.5 22.5V25.5C5.5 26.05 5.95 26.5 6.5 26.5H19.4C20.7 26.5 21.95 25.98 22.85 25.05L26.75 21.05C27.42 20.36 27.32 19.22 26.55 18.65C25.85 18.14 24.88 18.24 24.28 18.88L21.3 21.85H14.2"
      stroke="#B89A5E"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.5 21.6L8.35 19.45C9.15 18.85 10.14 18.55 11.15 18.6L15.4 18.8C16.55 18.85 17.45 19.78 17.45 20.92C17.45 21.44 17.02 21.85 16.5 21.85H13.5"
      stroke="#B89A5E"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const JOURNEY_STAGES = [
  {
    id: 'design',
    title: 'Design Your Website',
    caption: 'Craft your story & ceremony pages',
    Icon: JourneyWebsiteIcon,
    delayMs: 100,
  },
  {
    id: 'wishlist',
    title: 'Curate Your Wishlist',
    caption: 'Optional keepsakes shared gently',
    Icon: JourneyWishlistIcon,
    delayMs: 240,
  },
  {
    id: 'share',
    title: 'Share Your Happiness',
    caption: 'Invite loved ones near and far',
    Icon: JourneyShareIcon,
    delayMs: 380,
  },
  {
    id: 'shagun',
    title: 'Receive Love & Shagun',
    caption: 'Warm blessings & thoughtful gifting',
    Icon: JourneyHeartInHandIcon,
    delayMs: 520,
  },
] as const;

export const Hero: React.FC<HeroProps> = ({
  onCreatePage,
  onExploreDemo,
  onExplorePricing,
}) => {
  return (
    <section className="relative overflow-hidden bg-[#FAF7F2] border-b border-[#E4D5C3] py-14 sm:py-18 lg:py-24">
      {/* Subtle organic ivory & champagne ambient canvas */}
      <LiquidAmbientCanvas
        primaryColor="#782F40"
        accentColor="#C9A25D"
        secondaryColor="#E4D5C3"
        intensity="subtle"
      />

      {/* Subtle architectural motif in corner */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 opacity-16 shagun-anim-floating-elements"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
          {/* Left Column: Minimal Editorial Identity, Headline & CTA */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-7 shagun-anim-liquid-silk">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <span
                  aria-hidden="true"
                  className="shagun-liquid-ripple-ring pointer-events-none absolute inset-0 rounded-full border border-[#B89A5E]/55"
                />
                <ShagunShriCircularLogo
                  variant="light"
                  className="relative z-10 w-20 h-20 sm:w-22 sm:h-22 rounded-full ring-1 ring-[#9C6A2C]/35 shadow-sm"
                />
              </div>
              <div className="space-y-0.5">
                <div className="text-xs sm:text-sm font-semibold text-[#782F40]">
                  {BRAND_CONFIG.brandName}
                </div>
                <div className="shagunshri-tagline-fade font-serif-luxury italic text-base sm:text-lg text-[#9C6A2C]">
                  {BRAND_CONFIG.officialTagline}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h1
                className="font-serif-luxury text-4xl sm:text-5xl lg:text-[62px] font-semibold text-[#782F40] leading-[1.06] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Beautiful Websites.
                <br />
                Meaningful Shagun.
              </h1>

              <p className="text-base sm:text-lg text-[#262626]/80 leading-relaxed max-w-lg">
                Create a warm, personalised celebration website rooted in Indian traditions, family affection, and heartfelt blessings.
              </p>
            </div>

            {/* Primary & Secondary CTAs + Quiet Policy Line */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
                <button
                  type="button"
                  onClick={onCreatePage}
                  data-testid="hero-start-designing-btn"
                  className="shagun-liquid-sheen-target inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(120,47,64,0.45)] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Start Designing</span>
                  <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
                </button>

                <button
                  type="button"
                  onClick={onExploreDemo}
                  data-testid="hero-explore-website-designs-btn"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-white/90 hover:bg-[#FAF7F2] text-[#782F40] border border-[#782F40]/35 text-sm font-semibold transition-all duration-300 hover:border-[#782F40] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore Website Designs</span>
                </button>

                {onExplorePricing && (
                  <button
                    type="button"
                    onClick={onExplorePricing}
                    className="inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-[#782F40]/85 hover:text-[#782F40] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    View Memberships
                  </button>
                )}
              </div>

              <p className="text-xs sm:text-sm font-medium text-[#782F40]/90 tracking-wide">
                Free to Design · Pay to Publish.
              </p>
            </div>
          </div>

          {/* Right Column: Editorial Celebration Preview Showcase */}
          <div className="lg:col-span-6 flex flex-col justify-between shagun-anim-liquid-silk shagun-stagger-2">
            <div className="group shagun-liquid-sheen-target relative rounded-2xl overflow-hidden border border-[#D5C3AA] bg-white h-full min-h-[360px] sm:min-h-[430px] flex flex-col justify-end shadow-[0_22px_48px_-20px_rgba(62,25,34,0.24)]">
              <OptimizedPicture
                src={SHAGUNLY_IMAGES.heroWedding}
                alt="Aarav and Ananya luxury Indian celebration website showcase on ShagunShri"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                loading="eager"
                fetchPriority="high"
              />
              {/* Measured Contrast Scrim for Crisp Text Legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#190B0E]/88 via-[#190B0E]/36 to-transparent" />

              {/* Subtle Hairline Gold Frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-xl border border-[#E4D5C3]/30"
              />

              <div className="relative z-10 p-6 sm:p-8 text-[#FAF7F2] space-y-4">
                <div className="flex items-center justify-between gap-4 text-xs text-[#E4D5C3]">
                  <span>Personalised Indian Celebration Websites</span>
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
                    Explore Live Demo →
                  </button>
                </div>

                <div className="pt-3 border-t border-white/20 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FAF7F2]/90">
                  <span>Stories, Ceremonies &amp; Warm Blessings</span>
                  <span className="text-[#E4D5C3] font-medium">
                    Optional, Voluntary Wishlist
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Four-Stage Animated Homepage Journey on Warm Ivory */}
        <div
          data-testid="homepage-journey-strip"
          aria-label="ShagunShri celebration journey"
          className="mt-16 sm:mt-20 pt-12 sm:pt-14 border-t border-[#E4D5C3]/85"
        >
          <div className="relative">
            {/* Thin animated muted gold connecting line across the four icon medallions */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-7 left-[12.5%] right-[12.5%] h-px overflow-hidden pointer-events-none"
            >
              <div
                className="shagun-journey-line h-full w-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(184,154,94,0.35) 0%, rgba(184,154,94,0.9) 50%, rgba(184,154,94,0.35) 100%)',
                }}
              />
            </div>

            <ol className="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10 md:gap-6">
              {JOURNEY_STAGES.map((stage, index) => {
                const StageIcon = stage.Icon;
                return (
                  <li
                    key={stage.id}
                    data-testid={`journey-stage-${stage.id}`}
                    className="shagun-journey-step relative flex flex-col items-center text-center px-2"
                    style={{ animationDelay: `${stage.delayMs}ms` }}
                  >
                    {/* Delicate directional arrow indicator along the connecting line */}
                    {index < JOURNEY_STAGES.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="hidden md:inline-flex items-center justify-center absolute top-[19px] -right-3 text-xs text-[#B89A5E] bg-[#FAF7F2] px-1.5 leading-none"
                      >
                        →
                      </span>
                    )}

                    {/* Muted Gold Outline Icon Medallion */}
                    <div className="w-14 h-14 rounded-full bg-[#FAF7F2] border border-[#B89A5E]/55 flex items-center justify-center mb-4">
                      <StageIcon />
                    </div>

                    {/* Elegant Maroon Serif Stage Title */}
                    <h3 className="font-serif-luxury text-xl font-semibold text-[#782F40] tracking-tight leading-snug">
                      {stage.title}
                    </h3>

                    {/* Minimal Whisper-Light Supporting Line */}
                    <p
                      className="mt-1.5 text-xs text-[#262626]/65 max-w-[230px] leading-relaxed"
                      style={{ textWrap: 'balance' }}
                    >
                      {stage.caption}
                    </p>

                    {/* Subtle vertical connector on mobile */}
                    {index < JOURNEY_STAGES.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="sm:hidden mt-6 w-px h-6 bg-[#B89A5E]/40"
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
};
