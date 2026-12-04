import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  DemoWeddingData,
  WEDDING_THEMES,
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
      title: 'Design Your Celebration Website',
      description:
        'Whether it’s a Wedding, Engagement, Griha Pravesh, Birthday, Anniversary, or Baby Shower—craft your story, itinerary, and gallery with timeless Indian aesthetics.',
      outcome: 'Supports all 13 Indian celebration categories',
    },
    {
      num: '02',
      title: 'Curate an Optional Wishlist',
      description:
        'If you wish, gently share meaningful keepsakes, home essentials, or life milestones you are building together—kept entirely optional and voluntary.',
      outcome: 'Personalised stories first · Voluntary gifting',
    },
    {
      num: '03',
      title: 'Share Joy & Receive Warm Blessings',
      description:
        'Invite loved ones near and far with one graceful celebration link, welcome heartfelt guestbook wishes, and celebrate affection steeped in Indian tradition.',
      outcome: 'Built around warmth, generosity, and family',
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
              Thoughtful Celebrations · Every Occasion. Every Family.
            </div>
            <h2
              className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Rooted in Indian Tradition, Warmth &amp; Generosity.
            </h2>
            <p className="text-sm sm:text-base text-[#262626]/75 leading-relaxed">
              Designed around the grace of Indian hospitality—putting your story, ceremonies, and loved ones at the centre of every celebration.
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
            <span>Start Designing</span>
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
                Pick any celebration category below to craft a personalised website, digital invitation card, and optional curated wishlist.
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
                      Website · Optional Wishlist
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
                  Celebrate Milestones With Thoughtful Keepsakes
                </h2>
                <p className="text-sm text-[#262626]/75 leading-relaxed">
                  Share your family story warmly while giving loved ones gentle clarity—with zero expectations or awkward obligations.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="p-4 rounded-xl bg-[#FAF7F2]/85 border border-[#E4D5C3]/80 space-y-1.5 transition-colors hover:border-[#B89A5E]">
                  <h3 className="text-sm font-semibold text-[#782F40]">
                    01. Thoughtful Keepsake Wishes
                  </h3>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">
                    Curate homeware, cherished experiences, or family heirloom inspirations so loved ones know what you genuinely treasure.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF7F2]/85 border border-[#E4D5C3]/80 space-y-1.5 transition-colors hover:border-[#B89A5E]">
                  <h3 className="text-sm font-semibold text-[#782F40]">
                    02. Keepsake Blessings Archive
                  </h3>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">
                    Every guest note, warm wish, and thoughtful remembrance stays neatly preserved in one celebratory family archive.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF7F2]/85 border border-[#E4D5C3]/80 space-y-1.5 transition-colors hover:border-[#B89A5E]">
                  <h3 className="text-sm font-semibold text-[#782F40]">
                    03. Culturally Graceful &amp; Dignified
                  </h3>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">
                    Framed with warm Indian hospitality and storytelling rather than transactional storefronts or gift pressure.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF7F2]/85 border border-[#E4D5C3]/80 space-y-1.5 transition-colors hover:border-[#B89A5E]">
                  <h3 className="text-sm font-semibold text-[#782F40]">
                    04. One Link for Invitations &amp; Family
                  </h3>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">
                    Include your personalised ShagunShri celebration link on digital invitation cards so family near and far feel close.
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
                  Offer a Blessing Your Loved Ones Truly Remember
                </h2>
                <p className="text-sm text-[#FAF7F2]/80 leading-relaxed">
                  Whether attending in person or sending blessings from afar, guests enjoy warmth, story, and emotional connection first.
                </p>
              </div>

              <div className="relative z-10 space-y-4 pt-4 border-t border-white/15 text-xs">
                <div>
                  <div className="font-semibold text-[#E4D5C3]">
                    Meaningful Milestone Selection
                  </div>
                  <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                    Explore the personal dreams and home milestones your loved ones are building—from welcoming a new home to celebrating a joyful union.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-[#E4D5C3]">
                    Rooted in Affection &amp; Tradition
                  </div>
                  <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                    Honour timeless Indian Shagun traditions—where heartfelt wishes, blessings, and presence are always treasured above all.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-[#E4D5C3]">
                    Completely Voluntary &amp; Optional
                  </div>
                  <p className="text-[#FAF7F2]/75 mt-0.5 leading-relaxed">
                    Guests are welcomed to explore ceremony schedules, leave warm notes, and browse wishlist ideas with zero financial expectation.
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
                Switch themes or inspect curated keepsake inspirations below, then open the full interactive celebration website.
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
                        <div className="pt-3 border-t border-[#E4D5C3] text-xs text-[#262626]/70">
                          Optional celebration wishlist item — shared gracefully with loved ones without obligation.
                        </div>

                        <button
                          type="button"
                          onClick={onOpenFullDemo}
                          className="shagun-liquid-sheen-target w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Explore Full Celebration Demo →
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
                Website Designer · {WEDDING_THEMES.length} Original Indian Celebration Themes
              </div>
              <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626]">
                Rich, Colourful Indian Celebration Aesthetics
              </h2>
              <p className="text-sm sm:text-base text-[#262626]/75 leading-relaxed">
                From Banarasi Sindoor Crimson, Jaipur Gulabi Pink, and Haldi Marigold Sunshine to Maharani Palace and Imperial Gold—choose ready-made website designs and personalise your colours, photographs, and story effortlessly inside the Website Designer.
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

const HOMEPAGE_JOURNEY_FAQS = [
  {
    id: 'home-faq-1',
    category: 'Design & Publishing',
    question: 'Can I design and preview my celebration website before publishing?',
    answer:
      'Yes. ShagunShri follows a Free to Design · Pay to Publish philosophy. You can explore templates, customise layouts, write your story, and preview across desktop, tablet, and mobile privately before choosing a publishing membership.',
  },
  {
    id: 'home-faq-2',
    category: 'For Celebration Hosts',
    question: 'Which occasions and celebrations does ShagunShri support?',
    answer:
      'ShagunShri supports every joyful Indian milestone—including Weddings, Engagements, Birthdays, Anniversaries, Housewarming / Griha Pravesh, Naming Ceremonies, Baby Showers, Farewells, Graduations, Retirements, Business Inaugurations, Religious Celebrations, and Custom Celebrations.',
  },
  {
    id: 'home-faq-3',
    category: 'For Guests',
    question: 'Is the Gift Wishlist mandatory on every celebration website?',
    answer:
      'No. Wishlist-based gifting is completely optional and entirely voluntary. Hosts may enable a curated wishlist alongside their story and ceremony schedule, or publish a celebration website purely to share invitations, photographs, and warm wishes.',
  },
  {
    id: 'home-faq-4',
    category: 'For Celebration Hosts',
    question: 'How does ShagunShri honour traditional Indian gifting etiquette?',
    answer:
      'ShagunShri celebrates Indian traditions where affection, family presence, and heartfelt blessings come first. Wishlists and thoughtful Shagun are presented gently as voluntary inspirations rather than expectations.',
  },
] as const;

const STUDIO_EXPERIENCE_PILLARS = [
  {
    id: 'story',
    label: 'Website & Story',
    title: 'Craft Your Celebration Narrative',
    summary:
      'Design an inviting digital home for your ceremony schedule, venue guide, photo gallery, and family welcome message.',
    highlights: [
      '60 ready-made website designs & 40 heritage colour themes',
      'No coding required · Mobile-responsive websites',
      'Full-screen mobile, tablet & desktop Website Preview',
    ],
  },
  {
    id: 'share',
    label: 'Invitations & Wishes',
    title: 'Share Joy Across Generations',
    summary:
      'Deliver warm digital invitations, gather RSVPs calmly, and treasure heartfelt guestbook blessings in one family archive.',
    highlights: [
      'Personalised celebration web link & digital card',
      'Thoughtful bilingual invitation support',
      'Private or family-only visibility options',
    ],
  },
  {
    id: 'wishlist',
    label: 'Optional Wishlist',
    title: 'Thoughtful & Entirely Voluntary',
    summary:
      'When enabled by the host, share gentle keepsake ideas and family milestones rooted in warmth—never pressure.',
    highlights: [
      'Optional module — toggle off anytime',
      'Keepsakes, experiences & cherished wishes',
      'Centred on blessings, affection & gratitude',
    ],
  },
] as const;

export const TransparentServiceFeeSection: React.FC<{
  onExploreDemo: () => void;
  onExplorePricing?: () => void;
}> = ({ onExploreDemo, onExplorePricing }) => {
  const [selectedPillarId, setSelectedPillarId] = useState<'story' | 'share' | 'wishlist'>('story');
  const activePillar =
    STUDIO_EXPERIENCE_PILLARS.find((p) => p.id === selectedPillarId) ||
    STUDIO_EXPERIENCE_PILLARS[0];

  return (
    <section className="relative overflow-hidden bg-[#FAF7F2] border-b border-[#E4D5C3] py-16 sm:py-22">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left 6 Columns */}
          <LiquidReveal className="lg:col-span-6 space-y-5">
            <div className="text-xs font-semibold text-[#782F40]">
              Thoughtful Publishing · Built Around Family Traditions
            </div>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-[#262626]">
              Free to Design. Pay to Publish When Ready.
            </h2>
            <p className="text-sm sm:text-base text-[#262626]/80 leading-relaxed">
              Design your entire celebration website freely in your private studio, refine every photograph and ceremony detail at your own pace, and publish when your family is ready to share.
            </p>

            <div className="space-y-3 pt-2 text-sm text-[#262626]/85">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>Free Private Draft Studio:</strong> Experiment with complete website templates, colour themes, and layouts before publishing.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>Optional, Voluntary Wishlist:</strong> Enable curated gift inspirations only if you wish, or publish a pure celebration website.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>Affection Over Expectations:</strong> Built to honour Indian family warmth, hospitality, and heartfelt blessings.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-1" />
                <span>
                  <strong>One-Time Celebration Memberships:</strong> Clear publishing tiers tailored for intimate family gatherings to multi-day celebrations.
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
                  <span>View Plans &amp; Memberships</span>
                  <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
                </button>
              </div>
            )}
          </LiquidReveal>

          {/* Right 6 Columns: Interactive Experience Explorer (Warm & Voluntary) */}
          <LiquidReveal className="lg:col-span-6" delayMs={100}>
            <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 sm:p-8 space-y-6 shadow-[0_14px_34px_-22px_rgba(120,47,64,0.2)]">
              <div className="flex items-center justify-between border-b border-[#E4D5C3] pb-4 gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#782F40]">
                    The ShagunShri Experience
                  </div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Thoughtful Celebration Crafting
                  </h3>
                </div>
                <span className="text-xs font-semibold text-[#9C6A2C] shrink-0">
                  Optional Wishlist
                </span>
              </div>

              <div>
                <div className="grid grid-cols-3 gap-2">
                  {STUDIO_EXPERIENCE_PILLARS.map((pillar) => (
                    <button
                      key={pillar.id}
                      type="button"
                      onClick={() => setSelectedPillarId(pillar.id)}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all duration-200 cursor-pointer ${
                        selectedPillarId === pillar.id
                          ? 'bg-[#782F40] text-white border-[#782F40] shadow-xs'
                          : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                      }`}
                    >
                      {pillar.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3 text-sm">
                <div className="font-serif-luxury text-xl font-bold text-[#782F40]">
                  {activePillar.title}
                </div>
                <p className="text-xs text-[#262626]/80 leading-relaxed">
                  {activePillar.summary}
                </p>
                <ul className="space-y-2 pt-2 border-t border-[#E4D5C3]/70 text-xs text-[#262626]/85">
                  {activePillar.highlights.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#B89A5E] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between gap-4 text-xs text-[#262626]/65">
                <span>Free to Design · Pay to Publish.</span>
                <button
                  type="button"
                  onClick={onExploreDemo}
                  className="font-semibold text-[#782F40] hover:underline cursor-pointer shrink-0"
                >
                  Open Live Celebration Demo →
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
  const [openId, setOpenId] = useState<string>(HOMEPAGE_JOURNEY_FAQS[0].id);

  const categories = ['All', 'Design & Publishing', 'For Celebration Hosts', 'For Guests'];
  const filtered =
    selectedCategory === 'All'
      ? HOMEPAGE_JOURNEY_FAQS
      : HOMEPAGE_JOURNEY_FAQS.filter((f) => f.category === selectedCategory);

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

