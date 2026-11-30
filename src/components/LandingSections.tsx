import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import {
  DemoWeddingData,
  SHAGUNLY_FAQS,
  WEDDING_THEMES,
  calculateShagunBreakdown,
  formatInr,
} from '../data/shagunlyData';
import {
  CELEBRATION_CATEGORIES,
  CelebrationCategorySlug,
} from '../data/membershipArchitecture';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { OptimizedPicture } from './OptimizedPicture';
import { LiquidAmbientCanvas, LiquidReveal } from './LiquidBackdrop';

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
    <section
      id="how-it-works"
      className="relative overflow-hidden bg-[#FAF7F2] border-b border-[#E4D5C3] py-16 sm:py-22"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <LiquidReveal>
          <div className="max-w-2xl mb-12 space-y-3">
            <div className="text-xs font-semibold text-[#782F40]">
              How ShagunShri V2.0 Works · Every Occasion. Every Celebration.
            </div>
            <h2
              className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              100% Shagun Direct to Your Family. 0% Commission.
            </h2>
            <p className="text-sm sm:text-base text-[#262626]/75 leading-relaxed">
              Designed around the warmth of Indian hospitality—combining Direct UPI gifting, a Dedicated Gift Wishlist, and your Digital Bahi-Khata ledger.
            </p>
          </div>
        </LiquidReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {steps.map((s, idx) => (
            <LiquidReveal key={s.num} delayMs={idx * 90}>
              <div className="group shagun-liquid-sheen-target h-full bg-white rounded-2xl border border-[#E4D5C3] hover:border-[#B89A5E] p-7 flex flex-col justify-between space-y-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_18px_36px_-18px_rgba(120,47,64,0.2)]">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-serif-luxury text-4xl font-bold text-[#B89A5E] leading-none tabular-nums">
                      {s.num}.
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-px w-14 bg-gradient-to-r from-[#B89A5E]/70 to-transparent"
                    />
                  </div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626] group-hover:text-[#782F40] transition-colors">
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
            </LiquidReveal>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onCreatePage}
            className="shagun-liquid-sheen-target inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-xs sm:text-sm font-semibold shadow-[0_10px_22px_-10px_rgba(120,47,64,0.45)] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Start Your Free Celebration Page</span>
            <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
          </button>
          <button
            type="button"
            onClick={onExploreDemo}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg bg-white hover:bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] hover:border-[#B89A5E] text-xs sm:text-sm font-semibold transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>See Live Celebration Demo</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export const CelebrationCategoriesShowcaseSection: React.FC<{
  seededDemos: DemoWeddingData[];
  onSelectCategoryToCreate: (categorySlug: CelebrationCategorySlug) => void;
  onPreviewCelebration: (slug: string, isWedding: boolean) => void;
}> = ({ seededDemos, onSelectCategoryToCreate, onPreviewCelebration }) => {
  return (
    <section
      id="celebrations"
      className="relative overflow-hidden bg-white border-b border-[#E4D5C3] py-16 sm:py-22"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <LiquidReveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="text-xs font-semibold text-[#782F40]">
                Every Occasion · Every Celebration · 13 Supported Categories
              </div>
              <h2
                className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626]"
                style={{ textWrap: 'balance' }}
              >
                Built for Every Milestone in Indian Family Life
              </h2>
              <p className="text-sm sm:text-base text-[#262626]/75 leading-relaxed">
                Pick any celebration category below to launch a tailored website, digital invitation card, gift wishlist, and 0% commission Direct UPI ledger.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {seededDemos.slice(0, 4).map((demo) => {
                const profile = getCelebrationProfile(demo.celebrationCategory);
                const isWedding = profile.slug === 'wedding';
                return (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => onPreviewCelebration(demo.slug, isWedding)}
                    className="shagun-liquid-sheen-target px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#F3E9D8] border border-[#E4D5C3] hover:border-[#B89A5E] text-xs font-semibold text-[#782F40] transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {demo.coupleNames} · {profile.shortTag} →
                  </button>
                );
              })}
            </div>
          </div>
        </LiquidReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {CELEBRATION_CATEGORIES.map((cat, idx) => {
            const profile = getCelebrationProfile(cat.slug);
            return (
              <LiquidReveal key={cat.id} delayMs={Math.min(idx * 40, 240)}>
                <div className="group shagun-liquid-sheen-target h-full rounded-2xl border border-[#E4D5C3] hover:border-[#B89A5E] bg-[#FAF7F2] p-5 flex flex-col justify-between space-y-4 transition-all duration-400 hover:-translate-y-1 hover:shadow-[0_14px_28px_-16px_rgba(120,47,64,0.22)]">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#9C6A2C] font-semibold">
                      <span className="tabular-nums">
                        {String(idx + 1).padStart(2, '0')}. {profile.hindiSubtitle}
                      </span>
                    </div>
                    <h3 className="font-serif-luxury text-2xl font-bold text-[#262626] group-hover:text-[#782F40] transition-colors leading-snug">
                      {cat.title}
                    </h3>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E4D5C3] flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#262626]/60 truncate">
                      Direct UPI · Wishlist
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectCategoryToCreate(cat.slug)}
                      className="font-semibold text-[#782F40] group-hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Create Page →
                    </button>
                  </div>
                </div>
              </LiquidReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export const BenefitsForCouplesAndGuestsSection: React.FC = () => {
  return (
    <section className="relative overflow-hidden bg-[#FAF7F2] border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Benefits for Celebration Hosts (7 columns) */}
          <LiquidReveal className="lg:col-span-7">
            <div className="h-full bg-white rounded-2xl border border-[#E4D5C3] p-7 sm:p-9 space-y-6 shadow-[0_14px_34px_-22px_rgba(38,38,38,0.16)]">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#782F40]">
                  Benefits for Celebration Hosts
                </div>
                <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
                  Celebrate Milestones With Gifts You Truly Treasure
                </h2>
                <p className="text-sm text-[#262626]/75 leading-relaxed">
                  No more storing twenty identical dinner sets or losing track of physical shagun lifafas during busy family gatherings.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="p-4 rounded-xl bg-[#FAF7F2]/85 border border-[#E4D5C3]/80 space-y-1.5 transition-colors hover:border-[#B89A5E]">
                  <h3 className="text-sm font-semibold text-[#782F40]">
                    01. Zero Duplicate Physical Gifts
                  </h3>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">
                    Direct family generosity toward your first home setup, milestone celebration trips, baby nursery essentials, or bespoke furniture.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF7F2]/85 border border-[#E4D5C3]/80 space-y-1.5 transition-colors hover:border-[#B89A5E]">
                  <h3 className="text-sm font-semibold text-[#782F40]">
                    02. Permanent Digital Bahi-Khata Archive
                  </h3>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">
                    Every blessing saves the guest’s name, relationship, milestone blessed, and personal note in one verified Digital Bahi-Khata ledger.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF7F2]/85 border border-[#E4D5C3]/80 space-y-1.5 transition-colors hover:border-[#B89A5E]">
                  <h3 className="text-sm font-semibold text-[#782F40]">
                    03. Culturally Graceful &amp; Dignified
                  </h3>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">
                    Framed with warm Indian hospitality and storytelling rather than transactional e-commerce checkout carts.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF7F2]/85 border border-[#E4D5C3]/80 space-y-1.5 transition-colors hover:border-[#B89A5E]">
                  <h3 className="text-sm font-semibold text-[#782F40]">
                    04. One Link for Invitations &amp; WhatsApp
                  </h3>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">
                    Include your personalised ShagunShri link and scannable QR code on your digital invitation card so guests near and far can bless you.
                  </p>
                </div>
              </div>
            </div>
          </LiquidReveal>

          {/* Benefits for Celebration Guests (5 columns) */}
          <LiquidReveal className="lg:col-span-5" delayMs={120}>
            <div className="relative overflow-hidden h-full bg-[#1F1A1C] text-[#FAF7F2] rounded-2xl border border-[#B89A5E]/45 p-7 sm:p-9 flex flex-col justify-between space-y-6 shadow-[0_20px_42px_-20px_rgba(24,14,18,0.45)]">
              <LiquidAmbientCanvas
                primaryColor="#782F40"
                accentColor="#D4AF37"
                secondaryColor="#5E2331"
                darkSurface={true}
                intensity="editorial"
              />

              <div className="relative z-10 space-y-3">
                <div className="text-xs font-semibold text-[#D4AF37]">
                  Benefits for Celebration Guests
                </div>
                <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-white">
                  Give a Blessing Your Loved Ones Truly Remember
                </h2>
                <p className="text-sm text-[#FAF7F2]/80 leading-relaxed">
                  Whether attending in person or sending blessings from abroad, guests enjoy complete clarity and emotional connection.
                </p>
              </div>

              <div className="relative z-10 space-y-4 pt-4 border-t border-white/15 text-xs">
                <div>
                  <div className="font-semibold text-[#E4D5C3]">
                    Meaningful Milestone Selection
                  </div>
                  <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                    Know the exact memory you helped create—from setting up a new Griha Pravesh dining table to blessing a child’s milestone fund.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-[#E4D5C3]">
                    Auspicious Shagun Denominations
                  </div>
                  <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                    One-tap traditional shagun amounts (₹501, ₹1,001, ₹2,101, ₹5,001) or any custom contribution directly via UPI.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-[#E4D5C3]">
                    100% Direct UPI · 0% Commission Transparency
                  </div>
                  <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                    No hidden deductions or compulsory guest fees. 100% of your intended Shagun goes directly to the celebration host via UPI.
                  </p>
                </div>
              </div>
            </div>
          </LiquidReveal>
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
  const activeProfile = getCelebrationProfile(demoData.celebrationCategory);
  const previewPrefix = activeProfile.slug === 'wedding' ? 'w' : 'c';
  const percent =
    activeGoal && activeGoal.targetAmount > 0
      ? Math.min(100, Math.round((activeGoal.raisedAmount / activeGoal.targetAmount) * 100))
      : 0;

  return (
    <section className="bg-white border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <LiquidReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold text-[#782F40]">
                Interactive Celebration Website Preview · {activeProfile.shortTag}
              </div>
              <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
                Experience {demoData.coupleNames}’s Celebration Page
              </h2>
              <p className="text-sm text-[#262626]/75">
                Switch themes or inspect live dream wishlist milestones below, then launch the full demonstration website to test simulated guest contributions.
              </p>
            </div>

            {/* Interactive Theme Selector Buttons */}
            <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex-wrap">
              {WEDDING_THEMES.slice(0, 8).map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    demoData.themeId === theme.id
                      ? 'text-white font-semibold shadow-sm'
                      : 'text-[#262626]/80 hover:text-[#262626] hover:bg-white'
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
        </LiquidReveal>

        {/* Interactive Browser Window Frame with Fluid Theme Transition */}
        <LiquidReveal delayMs={80}>
          <div
            className="relative rounded-2xl border-2 overflow-hidden transition-all duration-500 shadow-[0_22px_50px_-24px_rgba(38,38,38,0.28)]"
            style={{
              background: activeTheme.heroBannerGradient || activeTheme.canvasBg,
              borderColor: activeTheme.accentColor,
              color: activeTheme.textColor,
            }}
          >
            <LiquidAmbientCanvas
              primaryColor={activeTheme.primaryColor}
              accentColor={activeTheme.accentColor}
              secondaryColor={activeTheme.secondaryAccentColor}
              darkSurface={activeTheme.isDarkTheme}
              intensity="subtle"
            />

            {/* Festive Top Ribbon */}
            <div
              className="relative z-10 h-1.5 w-full"
              style={{
                background: `linear-gradient(90deg, ${activeTheme.primaryColor} 0%, ${activeTheme.accentColor} 50%, ${activeTheme.secondaryAccentColor || activeTheme.accentColor} 100%)`,
              }}
            />

            {/* Window Top Bar */}
            <div className="relative z-10 px-5 py-3 bg-[#1F1A1C] text-[#FAF7F2] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[#D4AF37] font-semibold">ShagunShri Preview</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#E4D5C3]">/{previewPrefix}/{demoData.slug}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#FAF7F2]/75">Active Theme: {activeTheme.name}</span>
                <button
                  type="button"
                  onClick={onOpenFullDemo}
                  className="shagun-liquid-sheen-target px-3.5 py-1.5 rounded-lg bg-[#D4AF37] text-[#1F1A1C] font-semibold hover:bg-[#E4D5C3] transition-colors cursor-pointer"
                >
                  Open Full Interactive Demo →
                </button>
              </div>
            </div>

            {/* Window Content Split */}
            <div className="relative z-10 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div
                  className="text-xs font-semibold"
                  style={{ color: activeTheme.isDarkTheme ? activeTheme.accentColor : activeTheme.primaryColor }}
                >
                  {demoData.hashtag} · {demoData.weddingDate} · {demoData.venue}
                </div>
                <h3
                  className="font-serif-luxury text-3xl sm:text-4xl font-bold"
                  style={{ color: activeTheme.isDarkTheme ? '#FFFFFF' : '#262626' }}
                >
                  {demoData.coupleNames}
                </h3>
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: activeTheme.isDarkTheme ? 'rgba(255,255,255,0.82)' : 'rgba(38,38,38,0.8)' }}
                >
                  {demoData.welcomeNote}
                </p>

                {/* Wishlist Goal Selector Tabs */}
                <div className="space-y-2 pt-2">
                  <div
                    className="text-xs font-semibold opacity-80"
                    style={{ color: activeTheme.isDarkTheme ? '#E4D5C3' : '#262626' }}
                  >
                    Select a Dream Milestone to Inspect:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {demoData.wishlist.map((goal, idx) => (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => setActiveGoalIdx(idx)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-all duration-300 cursor-pointer ${
                          idx === activeGoalIdx
                            ? 'bg-[#782F40] text-white border-[#782F40] shadow-xs'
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
                <div className="lg:col-span-6 bg-[#FAF7F2] text-[#262626] rounded-xl border border-[#E4D5C3] overflow-hidden shadow-md">
                  <div className="grid grid-cols-1 sm:grid-cols-12">
                    <div className="sm:col-span-5 aspect-4/3 sm:aspect-auto overflow-hidden">
                      <OptimizedPicture
                        src={activeGoal.image}
                        alt={activeGoal.title}
                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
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
                        <div className="space-y-1.5 tabular-nums text-xs">
                          <div className="flex justify-between">
                            <span className="font-bold text-[#782F40]">
                              ₹{formatInr(activeGoal.raisedAmount)} blessed
                            </span>
                            <span className="text-[#262626]/65">
                              of ₹{formatInr(activeGoal.targetAmount)} ({percent}%)
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-[#E4D5C3] rounded-full overflow-hidden">
                            <div
                              className="shagun-liquid-sheen-ambient relative h-full bg-gradient-to-r from-[#782F40] to-[#B89A5E] rounded-full transition-all duration-700"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={onOpenFullDemo}
                          className="shagun-liquid-sheen-target w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold transition-colors cursor-pointer"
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
        </LiquidReveal>
      </div>
    </section>
  );
};

export const WeddingThemeShowcaseSection: React.FC<{
  activeThemeId: string;
  onPreviewThemeInDemo: (themeId: string) => void;
}> = ({ activeThemeId, onPreviewThemeInDemo }) => {
  const [filterMode, setFilterMode] = useState<
    'featured' | 'all' | 'standard' | 'premium' | 'exclusive'
  >('featured');

  const visibleThemes = WEDDING_THEMES.filter((theme, index) => {
    if (filterMode === 'featured') return index < 8;
    if (filterMode === 'standard') return theme.tierCategory === 'standard';
    if (filterMode === 'premium') return theme.tierCategory === 'premium';
    if (filterMode === 'exclusive') return theme.tierCategory === 'exclusive';
    return true;
  });

  return (
    <section id="themes" className="bg-white border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <LiquidReveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-3xl space-y-3">
              <div className="text-xs font-semibold text-[#782F40]">
                Website Customisation Studio · {WEDDING_THEMES.length} Original Indian Celebration Themes
              </div>
              <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626]">
                Rich, Colourful Indian Celebration Aesthetics
              </h2>
              <p className="text-sm sm:text-base text-[#262626]/75 leading-relaxed">
                From Banarasi Sindoor Crimson, Jaipur Gulabi Pink, and Haldi Marigold Sunshine to Maharani Palace and Imperial Gold—customise colours, typography pairings, 6 cover layouts, backdrops, and liquid motion inside the Studio.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'featured', label: 'Featured Signatures (8)' },
                  { id: 'all', label: `All ${WEDDING_THEMES.length} Themes` },
                  { id: 'standard', label: 'Standard' },
                  { id: 'premium', label: 'Premium' },
                  { id: 'exclusive', label: 'Shahi Exclusive (3)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all duration-300 ${
                    filterMode === tab.id
                      ? 'bg-[#782F40] text-white shadow-xs'
                      : 'bg-[#FAF7F2] text-[#262626]/80 border border-[#E4D5C3] hover:border-[#782F40]/40'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </LiquidReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {visibleThemes.map((theme, idx) => (
            <LiquidReveal key={theme.id} delayMs={Math.min(idx * 45, 220)}>
              <div
                className="group shagun-liquid-sheen-target h-full rounded-2xl border-2 overflow-hidden flex flex-col justify-between transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_18px_36px_-18px_rgba(32,20,16,0.28)]"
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
                      alt={`${theme.name} Indian celebration website theme`}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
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
                      <span>
                        {theme.tierCategory === 'exclusive'
                          ? 'Shahi Exclusive'
                          : theme.tierCategory === 'premium'
                            ? 'Premium Edition'
                            : 'Included Standard'}
                      </span>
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
                  {/* Full Jewel Swatch Dots */}
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-5 h-5 rounded-full border border-black/25 shadow-2xs"
                      style={{ backgroundColor: theme.primaryColor }}
                      title={`Primary: ${theme.primaryColor}`}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-black/25 shadow-2xs"
                      style={{ backgroundColor: theme.accentColor }}
                      title={`Accent: ${theme.accentColor}`}
                    />
                    {theme.secondaryAccentColor && (
                      <span
                        className="w-5 h-5 rounded-full border border-black/25 shadow-2xs"
                        style={{ backgroundColor: theme.secondaryAccentColor }}
                        title={`Highlight: ${theme.secondaryAccentColor}`}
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
                    className="px-3.5 py-2 rounded-lg text-xs font-bold transition-all duration-300 hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                    style={{
                      backgroundColor: theme.primaryColor,
                      color: theme.isDarkTheme ? '#0F1A36' : '#FFFFFF',
                    }}
                  >
                    {activeThemeId === theme.id ? 'Active in Demo ✓' : 'Preview Theme →'}
                  </button>
                </div>
              </div>
            </LiquidReveal>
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
    <section className="relative overflow-hidden bg-[#FAF7F2] border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left 6 Columns */}
          <LiquidReveal className="lg:col-span-6 space-y-5">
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
                  <strong>Free Preview on Shubh (0 Publication Credits):</strong> Design and preview your draft website with up to 5 demo guests for 15 days before paying.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>7 Revised Membership Tiers:</strong> Publish live anytime from Samriddhi (₹499), Saubhagya (₹899 · Recommended), Utsav (₹1,499), Maharaja (₹2,499), Rajsi (₹3,499), or Shahi (₹5,999).
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>Configurable Website Credits &amp; Add-Ons:</strong> Add extra Website Publication Credits (+1 for ₹399), guest packs (+25 from ₹99), or We Design For You concierge setup (from ₹499).
                </span>
              </div>
            </div>

            {onExplorePricing && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onExplorePricing}
                  className="shagun-liquid-sheen-target inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all duration-300 cursor-pointer"
                >
                  <span>Compare All 7 Memberships &amp; Package Builder</span>
                  <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
                </button>
              </div>
            )}
          </LiquidReveal>

          {/* Right 6 Columns: Interactive 0% Commission Direct UPI Estimator */}
          <LiquidReveal className="lg:col-span-6" delayMs={100}>
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 sm:p-8 space-y-6 shadow-[0_14px_34px_-22px_rgba(120,47,64,0.2)]">
              <div className="flex items-center justify-between border-b border-[#E4D5C3] pb-4">
                <div>
                  <div className="text-xs font-semibold text-[#782F40]">
                    Direct UPI Shagun Calculator
                  </div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    100% Reaches the Celebration Host
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  <span>0% Commission</span>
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
                      className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all duration-200 cursor-pointer tabular-nums ${
                        sampleGift === amt
                          ? 'bg-[#782F40] text-white border-[#782F40] shadow-xs'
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
          </LiquidReveal>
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
        <LiquidReveal>
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <div className="text-xs font-semibold text-[#782F40]">
              Frequently Asked Questions
            </div>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
              Everything Hosts &amp; Guests Ask About ShagunShri
            </h2>
          </div>
        </LiquidReveal>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#782F40] text-white border-[#782F40] shadow-xs'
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
                className={`rounded-xl border transition-colors duration-300 overflow-hidden ${
                  isOpen
                    ? 'border-[#B89A5E] bg-[#FAF7F2]'
                    : 'border-[#E4D5C3] bg-[#FAF7F2]/60 hover:border-[#B89A5E]'
                }`}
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
                  <div className="shagun-anim-fade-in px-6 pb-5 pt-2 text-sm text-[#262626]/80 leading-relaxed border-t border-[#E4D5C3]/50">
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
