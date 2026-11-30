import React from 'react';
import { AppRouteTab } from '../data/seoRoutes';
import { BRAND_CONFIG } from '../config/brandConfig';
import { ShagunShriCircularLogo } from './ShagunShriLogo';
import { PWAInstallButton } from './PWAInstallPrompt';
import { LiquidAmbientCanvas } from './LiquidBackdrop';

interface FooterProps {
  onNavigate: (tab: AppRouteTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, tab: AppRouteTab) => {
    e.preventDefault();
    onNavigate(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative overflow-hidden bg-[#1F1A1C] text-[#FAF7F2] border-t border-[#B89A5E]/35">
      {/* Subtle 24K liquid hairline rule at top of footer */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent"
      />

      <LiquidAmbientCanvas
        primaryColor="#782F40"
        accentColor="#B89A5E"
        secondaryColor="#3F1D27"
        darkSurface={true}
        intensity="subtle"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-4">
              <ShagunShriCircularLogo variant="dark" className="w-18 h-18 shrink-0" />
              <div>
                <span className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#FAF7F2] block">
                  {BRAND_CONFIG.brandName}
                </span>
                <p className="font-serif-luxury font-medium italic text-xl text-[#D4AF37] mt-0.5">
                  {BRAND_CONFIG.officialTagline}
                </p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#FAF7F2]/75 max-w-sm leading-relaxed">
              {BRAND_CONFIG.heroSupportingDescription}
            </p>
            <div className="pt-2">
              <PWAInstallButton />
            </div>
          </div>

          {/* Platform Links */}
          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-semibold text-[#D4AF37]">
              Explore {BRAND_CONFIG.brandName}
            </div>
            <ul className="space-y-2.5 text-sm text-[#FAF7F2]/80">
              <li>
                <a href="/" onClick={(e) => handleNav(e, 'home')} className="hover:text-[#E4D5C3] transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="/how-it-works" onClick={(e) => handleNav(e, 'how-it-works')} className="hover:text-[#E4D5C3] transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/pricing" onClick={(e) => handleNav(e, 'pricing')} className="hover:text-[#E4D5C3] transition-colors">
                  Memberships &amp; Pricing
                </a>
              </li>
              <li>
                <a href="/themes" onClick={(e) => handleNav(e, 'themes')} className="hover:text-[#E4D5C3] transition-colors">
                  Celebration Themes
                </a>
              </li>
              <li>
                <a href="/demo" onClick={(e) => handleNav(e, 'demo')} className="hover:text-[#E4D5C3] transition-colors">
                  View Live Demos
                </a>
              </li>
              <li>
                <a href="/faqs" onClick={(e) => handleNav(e, 'faqs')} className="hover:text-[#E4D5C3] transition-colors">
                  Frequently Asked Questions
                </a>
              </li>
            </ul>
          </div>

          {/* Host Studio & Business Model Transparency */}
          <div className="md:col-span-4 space-y-3">
            <div className="text-xs font-semibold text-[#D4AF37]">
              0% Gift Commission Promise
            </div>
            <p className="text-xs text-[#FAF7F2]/75 leading-relaxed">
              Free to design and preview on {BRAND_CONFIG.brandName}. Pay to publish from ₹499 while keeping 0% platform gift commission on every Direct UPI blessing sent to your family.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href="/create"
                onClick={(e) => handleNav(e, 'create')}
                className="shagun-liquid-sheen-target px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-xs font-semibold text-[#FAF7F2] border border-[#B89A5E]/40 transition-colors"
              >
                Start Designing for Free
              </a>
              <a
                href="/login"
                onClick={(e) => handleNav(e, 'login')}
                className="px-4 py-2 rounded-lg border border-white/20 hover:border-[#E4D5C3] text-xs font-semibold text-[#FAF7F2] transition-colors"
              >
                Host Login
              </a>
              <a
                href="/super-admin"
                onClick={(e) => handleNav(e, 'super-admin')}
                className="px-4 py-2 rounded-lg border border-[#B89A5E]/40 hover:border-[#E4D5C3] text-xs font-semibold text-[#E4D5C3] transition-colors"
              >
                Super Admin
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF7F2]/60">
          <div>
            © {new Date().getFullYear()} {BRAND_CONFIG.brandName} —{' '}
            <span className="font-serif-luxury italic text-[#D4AF37]">
              {BRAND_CONFIG.officialTagline}
            </span>{' '}
            · Crafted for modern Indian celebrations.
          </div>
          <div>
            Starter Tier Sandbox · Secure QR Lock &amp; 0% Commission · Real Payments Inactive
          </div>
        </div>
      </div>
    </footer>
  );
};
