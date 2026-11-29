import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Gift,
  Heart,
  Sparkles,
} from 'lucide-react';
import {
  DemoWeddingData,
  SHAGUNLY_FAQS,
  WEDDING_THEMES,
  calculateShagunBreakdown,
  formatInr,
} from '../data/shagunlyData';
import { OptimizedPicture } from './OptimizedPicture';

export const HowItWorksSection: React.FC<{
  onCreatePage: () => void;
  onExploreDemo: () => void;
}> = ({ onCreatePage, onExploreDemo }) => {
  const steps = [
    {
      num: '01',
      title: 'Choose Your Celebration & Create Your Page',
      description:
        'Whether it’s a Wedding, Engagement, Griha Pravesh, Birthday, Anniversary, or Baby Shower—launch your personalised celebration website & digital invitation card on our Free Shubh (₹0) plan.',
      outcome: 'Supports all 13 Indian celebration categories',
    },
    {
      num: '02',
      title: 'Curate Your Gift Wishlist & Direct UPI QR',
      description:
        'Add meaningful wishlist goals with photos, target amounts, and external product links alongside your demonstration Direct UPI QR code.',
      outcome: 'Supports both Direct Shagun & Wishlist Item contributions',
    },
    {
      num: '03',
      title: '100% Shagun via Direct UPI · Verify in Digital Bahi-Khata',
      description:
        'Guests send 100% Shagun directly to your UPI account with 0% commission and report their blessing. You verify and confirm receipts in your Digital Bahi-Khata.',
      outcome: '100% Shagun. 0% Commission. Zero platform deductions.',
    },
  ];

  return (
    <section id="how-it-works" className="bg-[#FAF7F2] border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12 space-y-3">
          <div className="text-xs font-semibold text-[#782F40]">
            How ShagunShri V2.0 Works · Every Occasion. Every Celebration.
          </div>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626] tracking-tight">
            100% Shagun Direct to Your Family. 0% Commission.
          </h2>
          <p className="text-sm sm:text-base text-[#262626]/75 leading-relaxed">
            Designed around the warmth of Indian hospitality—combining Direct UPI gifting, a Dedicated Gift Wishlist, and your Digital Bahi-Khata ledger.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((s) => (
            <div
              key={s.num}
              className="bg-white rounded-2xl border border-[#E4D5C3] p-7 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="font-serif-luxury text-3xl font-bold text-[#B89A5E]">
                  {s.num}.
                </div>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  {s.title}
                </h3>
                <p className="text-sm text-[#262626]/75 leading-relaxed">
                  {s.description}
                </p>
              </div>
              <div className="pt-4 border-t border-[#E4D5C3] text-xs font-semibold text-[#782F40]">
                {s.outcome}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onCreatePage}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Start Your Free Wedding Page</span>
            <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
          </button>
          <button
            type="button"
            onClick={onExploreDemo}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white hover:bg-[#E4D5C3]/25 text-[#262626] border border-[#E4D5C3] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>See Aarav &amp; Ananya’s Demo</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export const BenefitsForCouplesAndGuestsSection: React.FC = () => {
  return (
    <section className="bg-white border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Benefits for Couples (7 columns) */}
          <div className="lg:col-span-7 bg-[#FAF7F2] rounded-2xl border border-[#E4D5C3] p-7 sm:p-9 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#782F40]">
                Benefits for Wedding Couples
              </div>
              <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
                Begin Married Life With What You Actually Dream Of
              </h2>
              <p className="text-sm text-[#262626]/75 leading-relaxed">
                No more storing twenty identical dinner sets or losing track of physical shagun lifafas during busy reception nights.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#262626]">
                  01. Zero Duplicate Physical Gifts
                </h3>
                <p className="text-xs text-[#262626]/75 leading-relaxed">
                  Direct family generosity toward your first apartment down payment, honeymoon experiences, or bespoke furniture.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#262626]">
                  02. Permanent Digital Blessings Archive
                </h3>
                <p className="text-xs text-[#262626]/75 leading-relaxed">
                  Every contribution saves the guest’s name, relationship, milestone blessed, and personal note in one organized ledger.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#262626]">
                  03. Culturally Graceful &amp; Dignified
                </h3>
                <p className="text-xs text-[#262626]/75 leading-relaxed">
                  Framed with warm Indian hospitality and storytelling rather than transactional e-commerce checkout carts.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#262626]">
                  04. One Link for Invitations &amp; WhatsApp
                </h3>
                <p className="text-xs text-[#262626]/75 leading-relaxed">
                  Include your personalised ShagunShri link on your digital wedding card so guests near and far can send their blessings.
                </p>
              </div>
            </div>
          </div>

          {/* Benefits for Wedding Guests (5 columns) */}
          <div className="lg:col-span-5 bg-[#262626] text-[#FAF7F2] rounded-2xl border border-[#B89A5E]/40 p-7 sm:p-9 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#B89A5E]">
                Benefits for Wedding Guests
              </div>
              <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-white">
                Give a Gift the Couple Will Truly Remember
              </h2>
              <p className="text-sm text-[#FAF7F2]/80 leading-relaxed">
                Whether attending in person or sending blessings from abroad, guests enjoy complete clarity and emotional connection.
              </p>
            </div>

            <div className="space-y-4 pt-2 border-t border-white/15 text-xs">
              <div>
                <div className="font-semibold text-[#E4D5C3]">
                  Meaningful Milestone Selection
                </div>
                <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                  Know the exact memory you helped create—from a sunset dinner in Santorini to the couple’s first morning espresso bar.
                </p>
              </div>
              <div>
                <div className="font-semibold text-[#E4D5C3]">
                  Auspicious Shagun Denominations
                </div>
                <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                  One-tap traditional shagun amounts (₹1,100, ₹2,100, ₹5,100, ₹11,000, ₹21,000) or any custom amount.
                </p>
              </div>
              <div>
                <div className="font-semibold text-[#E4D5C3]">
                  Upfront 3% Service Fee Transparency
                </div>
                <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                  No hidden deductions. The 3% platform service fee is shown separately so guests know their full intended shagun reaches the couple.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const InteractiveHomepagePreviewSection: React.FC<{
  demoData: DemoWeddingData;
  onSelectTheme: (themeId: string) => void;
  onOpenFullDemo: () => void;
}> = ({ demoData, onSelectTheme, onOpenFullDemo }) => {
  const [activeGoalIdx, setActiveGoalIdx] = useState(0);
  const activeGoal = demoData.wishlist[activeGoalIdx] || demoData.wishlist[0];
  const activeTheme = WEDDING_THEMES.find((t) => t.id === demoData.themeId) || WEDDING_THEMES[0];
  const percent =
    activeGoal && activeGoal.targetAmount > 0
      ? Math.min(100, Math.round((activeGoal.raisedAmount / activeGoal.targetAmount) * 100))
      : 0;

  return (
    <section className="bg-[#FAF7F2] border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[#782F40]">
              Interactive Wedding Website Preview
            </div>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
              Experience {demoData.coupleNames}’s Celebration Page
            </h2>
            <p className="text-sm text-[#262626]/75">
              Switch themes or inspect live dream wishlist milestones below, then launch the full demonstration website to test simulated guest contributions.
            </p>
          </div>

          {/* Interactive Theme Selector Buttons */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-white border border-[#E4D5C3] flex-wrap">
            {WEDDING_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  demoData.themeId === theme.id
                    ? 'text-white font-semibold shadow-xs'
                    : 'text-[#262626]/80 hover:text-[#262626] hover:bg-[#FAF7F2]'
                }`}
                style={
                  demoData.themeId === theme.id
                    ? { backgroundColor: theme.primaryColor }
                    : undefined
                }
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                  style={{
                    backgroundColor:
                      demoData.themeId === theme.id ? theme.accentColor : theme.primaryColor,
                  }}
                />
                <span>{theme.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Browser Window Frame */}
        <div
          className="rounded-2xl border-2 overflow-hidden transition-all duration-300 shadow-sm"
          style={{
            background: activeTheme.heroBannerGradient || activeTheme.canvasBg,
            borderColor: activeTheme.accentColor,
            color: activeTheme.textColor,
          }}
        >
          {/* Festive Top Ribbon */}
          <div
            className="h-1.5 w-full"
            style={{
              background: `linear-gradient(90deg, ${activeTheme.primaryColor} 0%, ${activeTheme.accentColor} 50%, ${activeTheme.secondaryAccentColor || activeTheme.accentColor} 100%)`,
            }}
          />
          {/* Window Top Bar */}
          <div className="px-5 py-3 bg-[#262626] text-[#FAF7F2] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-[#B89A5E] font-semibold">ShagunShri Preview</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#E4D5C3]">/w/{demoData.slug}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[#FAF7F2]/70">Active Theme: {activeTheme.name}</span>
              <button
                type="button"
                onClick={onOpenFullDemo}
                className="px-3 py-1 rounded bg-[#B89A5E] text-[#262626] font-semibold hover:bg-[#E4D5C3] transition-colors cursor-pointer"
              >
                Open Full Interactive Demo →
              </button>
            </div>
          </div>

          {/* Window Content Split */}
          <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="text-xs font-medium" style={{ color: activeTheme.primaryColor }}>
                {demoData.hashtag} · {demoData.weddingDate} · {demoData.venue}
              </div>
              <h3 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
                {demoData.coupleNames}
              </h3>
              <p className="text-sm text-[#262626]/80 leading-relaxed">
                {demoData.welcomeNote}
              </p>

              {/* Wishlist Goal Selector Tabs */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-semibold text-[#262626]/70">
                  Select a Dream Milestone to Inspect:
                </div>
                <div className="flex flex-wrap gap-2">
                  {demoData.wishlist.map((goal, idx) => (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setActiveGoalIdx(idx)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        idx === activeGoalIdx
                          ? 'bg-[#782F40] text-white border-[#782F40]'
                          : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                      }`}
                    >
                      {goal.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Selected Goal Card Preview */}
            {activeGoal && (
              <div className="lg:col-span-6 bg-[#FAF7F2] rounded-xl border border-[#E4D5C3] overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-5 aspect-4/3 sm:aspect-auto">
                    <OptimizedPicture
                      src={activeGoal.image}
                      alt={activeGoal.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-7 p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#782F40]">
                        {activeGoal.category}
                      </div>
                      <h4 className="font-serif-luxury text-xl font-bold text-[#262626]">
                        {activeGoal.title}
                      </h4>
                      <p className="text-xs text-[#262626]/75 leading-relaxed">
                        {activeGoal.description}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1 tabular-nums text-xs">
                        <div className="flex justify-between">
                          <span className="font-bold text-[#782F40]">
                            ₹{formatInr(activeGoal.raisedAmount)} blessed
                          </span>
                          <span className="text-[#262626]/65">
                            of ₹{formatInr(activeGoal.targetAmount)} ({percent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#E4D5C3] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#782F40] rounded-full transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={onOpenFullDemo}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Simulate Shagun Contribution →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export const WeddingThemeShowcaseSection: React.FC<{
  activeThemeId: string;
  onPreviewThemeInDemo: (themeId: string) => void;
}> = ({ activeThemeId, onPreviewThemeInDemo }) => {
  return (
    <section id="themes" className="bg-white border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12 space-y-3">
          <div className="text-xs font-semibold text-[#782F40]">
            Vibrant Celebration Theme Showcase · 8 Curated Jewel-Toned Palettes
          </div>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626]">
            Rich, Colourful Indian Celebration Aesthetics
          </h2>
          <p className="text-sm sm:text-base text-[#262626]/75 leading-relaxed">
            From Banarasi Sindoor Crimson, Jaipur Gulabi Pink, and Haldi Marigold Sunshine to Mehendi Peacock Emerald, Jodhpur Cobalt, and Starlit Sangeet Sapphire—every ShagunShri celebration website radiates festive Indian vibrancy.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {WEDDING_THEMES.map((theme) => (
            <div
              key={theme.id}
              className="rounded-2xl border-2 overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-0.5 shadow-xs"
              style={{
                backgroundColor: theme.canvasBg,
                borderColor: theme.borderColor,
                color: theme.textColor,
              }}
            >
              <div>
                {/* Vibrant Dual-Tone Top Ribbon */}
                <div
                  className="h-2 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${theme.primaryColor} 0%, ${theme.accentColor} 50%, ${theme.secondaryAccentColor || theme.accentColor} 100%)`,
                  }}
                />
                <div
                  className="aspect-4/3 w-full overflow-hidden border-b relative bg-white"
                  style={{ borderColor: theme.borderColor }}
                >
                  <OptimizedPicture
                    src={theme.previewImage}
                    alt={`${theme.name} Indian wedding website theme`}
                    className="w-full h-full object-cover"
                  />
                  {/* Colour Mood Overlay Strip */}
                  <div
                    className="absolute inset-x-0 bottom-0 px-4 py-2 text-[11px] font-bold tracking-wide flex items-center justify-between"
                    style={{
                      background: `linear-gradient(90deg, ${theme.primaryColor}EE, ${theme.accentColor}EE)`,
                      color: theme.isDarkTheme ? '#0F1A36' : '#FFFFFF',
                    }}
                  >
                    <span>{theme.festiveMoodTag || theme.name}</span>
                    <span>{theme.defaultCoverLayout}</span>
                  </div>
                </div>
                <div className="p-5 space-y-2.5">
                  <div
                    className="flex items-center justify-between gap-2 text-[11px] font-bold"
                    style={{ color: theme.primaryColor }}
                  >
                    <span>{theme.tier}</span>
                    <span className="opacity-75 truncate">{theme.typographyNote.split('·')[0]}</span>
                  </div>
                  <h3 className="font-serif-luxury text-2xl font-bold leading-snug">
                    {theme.name}
                  </h3>
                  <p className="text-xs font-semibold opacity-90">
                    {theme.tagline}
                  </p>
                  <p className="text-xs opacity-75 leading-relaxed">
                    {theme.description}
                  </p>
                </div>
              </div>

              <div
                className="px-5 pb-5 pt-3 border-t flex items-center justify-between gap-3"
                style={{
                  borderColor: theme.borderColor,
                  background: theme.heroBannerGradient || theme.surfaceBg,
                }}
              >
                {/* Full 5-Colour Jewel Swatch Dots */}
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-5 h-5 rounded-full border border-black/25 shadow-2xs"
                    style={{ backgroundColor: theme.primaryColor }}
                    title={`Primary: ${theme.primaryColor}`}
                  />
                  <span
                    className="w-5 h-5 rounded-full border border-black/25 shadow-2xs"
                    style={{ backgroundColor: theme.accentColor }}
                    title={`Accent Gold/Coral: ${theme.accentColor}`}
                  />
                  {theme.secondaryAccentColor && (
                    <span
                      className="w-5 h-5 rounded-full border border-black/25 shadow-2xs"
                      style={{ backgroundColor: theme.secondaryAccentColor }}
                      title={`Festive Highlight: ${theme.secondaryAccentColor}`}
                    />
                  )}
                  <span
                    className="w-5 h-5 rounded-full border border-black/25 shadow-2xs"
                    style={{ backgroundColor: theme.canvasBg }}
                    title={`Canvas: ${theme.canvasBg}`}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onPreviewThemeInDemo(theme.id)}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                  style={{
                    backgroundColor: theme.primaryColor,
                    color: theme.isDarkTheme ? '#0F1A36' : '#FFFFFF',
                  }}
                >
                  {activeThemeId === theme.id ? 'Active in Demo ✓' : 'Preview Theme →'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const TransparentServiceFeeSection: React.FC<{
  onExploreDemo: () => void;
  onExplorePricing?: () => void;
}> = ({ onExploreDemo, onExplorePricing }) => {
  const [sampleGift, setSampleGift] = useState<number>(5100);
  const presets = [501, 1001, 2101, 5001, 11000, 21000];
  const breakdown = calculateShagunBreakdown(sampleGift, 0);

  return (
    <section className="bg-[#FAF7F2] border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left 6 Columns: V2.0 0% Commission + One-Time Membership Explanation */}
          <div className="lg:col-span-6 space-y-5">
            <div className="text-xs font-semibold text-[#782F40]">
              ShagunShri V2.0 Transparent Business Model
            </div>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626]">
              100% Shagun. 0% Commission. One-Time Memberships.
            </h2>
            <p className="text-sm sm:text-base text-[#262626]/80 leading-relaxed">
              We eliminated the 3% gift commission and guest service charges. Guests pay you directly via your own UPI QR code, and you choose a simple one-time membership based on your guest list size—starting at ₹0.
            </p>

            <div className="space-y-3 pt-2 text-sm text-[#262626]/85">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>0% Gift Commission &amp; ₹0 Guest Service Fee:</strong> Every rupee of Shagun goes directly to your bank account via UPI.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>Start Free on Shubh (₹0):</strong> Includes 5 guests, 1 event, 15 days validity, 2 standard themes, and 3 wishlist items.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>7 One-Time Joining Fee Tiers:</strong> Upgrade anytime to Samriddhi (₹399), Saubhagya (₹649 · Recommended), Utsav (₹1,099), Maharaja (₹1,699), Rajsi (₹2,099), or Shahi (₹4,299).
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>Configurable Add-On Packs:</strong> Add extra guests (+25 from ₹99), extra events (+1 from ₹99), or validity extensions whenever needed.
                </span>
              </div>
            </div>

            {onExplorePricing && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onExplorePricing}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Compare All 7 Memberships &amp; Package Builder</span>
                  <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
                </button>
              </div>
            )}
          </div>

          {/* Right 6 Columns: Interactive 0% Commission Direct UPI Estimator */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E4D5C3] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[#E4D5C3] pb-4">
              <div>
                <div className="text-xs font-semibold text-[#782F40]">
                  Direct UPI Shagun Calculator
                </div>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  100% Reaches the Celebration Host
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                0% Commission
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#262626]/75 mb-2">
                Select a Sample Auspicious Shagun Amount:
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {presets.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSampleGift(amt)}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                      sampleGift === amt
                        ? 'bg-[#782F40] text-white border-[#782F40]'
                        : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                    }`}
                  >
                    ₹{formatInr(amt)}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3 text-sm tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[#262626]/75">Shagun Gift Sent by Guest via UPI</span>
                <span className="font-semibold text-[#262626]">₹{formatInr(breakdown.giftAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#262626]/75">ShagunShri Gift Commission (0%)</span>
                <span className="font-semibold text-emerald-800">₹0 (0% Commission)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#262626]/75">Compulsory Guest Service Charge</span>
                <span className="font-semibold text-emerald-800">₹0 (None)</span>
              </div>
              <div className="pt-3 border-t border-[#E4D5C3] flex items-center justify-between text-base font-bold text-[#782F40]">
                <span>Direct UPI Amount Received by Family (100%)</span>
                <span>₹{formatInr(breakdown.coupleAllocation)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 text-xs text-[#262626]/65">
              <span>Verified in your Digital Bahi-Khata ledger.</span>
              <button
                type="button"
                onClick={onExploreDemo}
                className="font-semibold text-[#782F40] hover:underline cursor-pointer shrink-0"
              >
                Try Direct UPI in Live Demo →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const FaqSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [openId, setOpenId] = useState<string>(SHAGUNLY_FAQS[0]?.id || 'faq-1');

  const categories = ['All', 'For Celebration Hosts', 'For Guests', 'Pricing & 0% Commission'];
  const filtered =
    selectedCategory === 'All'
      ? SHAGUNLY_FAQS
      : SHAGUNLY_FAQS.filter((f) => f.category === selectedCategory);

  return (
    <section id="faqs" className="bg-white py-16 sm:py-22">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <div className="text-xs font-semibold text-[#782F40]">
            Frequently Asked Questions
          </div>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            Everything Couples &amp; Guests Ask About ShagunShri
          </h2>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#782F40] text-white border-[#782F40]'
                  : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {filtered.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                className="rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? '' : faq.id)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div>
                    <div className="text-[11px] font-semibold text-[#782F40] mb-0.5">
                      {faq.category}
                    </div>
                    <h3 className="font-serif-luxury text-xl font-bold text-[#262626]">
                      {faq.question}
                    </h3>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#782F40] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#262626]/60 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-[#262626]/80 leading-relaxed border-t border-[#E4D5C3]/50">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
