import React from 'react';
import { AppRouteTab } from '../data/seoRoutes';
import { SHAGUNLY_BRAND } from '../data/shagunlyData';
import { ShagunlyLogoMark } from './Navbar';
import { PWAInstallButton } from './PWAInstallPrompt';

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
    <footer className="bg-[#262626] text-[#FAF7F2] border-t border-[#B89A5E]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <ShagunlyLogoMark className="w-9 h-9" />
              <span className="font-serif-luxury text-3xl font-bold text-[#FAF7F2]">
                {SHAGUNLY_BRAND.name}
              </span>
            </div>
            <p className="font-serif-luxury italic text-xl text-[#E4D5C3]">
              “{SHAGUNLY_BRAND.primaryTagline}”
            </p>
            <p className="text-xs sm:text-sm text-[#FAF7F2]/75 max-w-sm leading-relaxed">
              {SHAGUNLY_BRAND.secondaryTagline} An Indian wedding gifting platform where couples create personalised wedding websites and dream wishlists.
            </p>
            <div className="pt-2">
              <PWAInstallButton />
            </div>
          </div>

          {/* Platform Links */}
          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-semibold text-[#B89A5E]">
              Explore Shagunly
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
                <a href="/themes" onClick={(e) => handleNav(e, 'themes')} className="hover:text-[#E4D5C3] transition-colors">
                  Wedding Themes
                </a>
              </li>
              <li>
                <a href="/demo" onClick={(e) => handleNav(e, 'demo')} className="hover:text-[#E4D5C3] transition-colors">
                  View Demo (Aarav &amp; Ananya)
                </a>
              </li>
              <li>
                <a href="/faqs" onClick={(e) => handleNav(e, 'faqs')} className="hover:text-[#E4D5C3] transition-colors">
                  Frequently Asked Questions
                </a>
              </li>
            </ul>
          </div>

          {/* Couple Studio & Business Model Transparency */}
          <div className="md:col-span-4 space-y-3">
            <div className="text-xs font-semibold text-[#B89A5E]">
              Transparent Gifting Promise
            </div>
            <p className="text-xs text-[#FAF7F2]/75 leading-relaxed">
              Free wedding website creation for every couple. A transparent 3% platform service fee on gift contributions is displayed separately to wedding guests, with full intended gift allocation to the couple (subject to payment processing arrangements).
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href="/create"
                onClick={(e) => handleNav(e, 'create')}
                className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-xs font-semibold text-[#FAF7F2] border border-[#B89A5E]/40 transition-colors"
              >
                Create Your Wedding Page
              </a>
              <a
                href="/login"
                onClick={(e) => handleNav(e, 'login')}
                className="px-4 py-2 rounded-lg border border-white/20 hover:border-[#E4D5C3] text-xs font-semibold text-[#FAF7F2] transition-colors"
              >
                Couple Login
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
            © {new Date().getFullYear()} Shagunly. Crafted for modern Indian wedding celebrations.
          </div>
          <div>
            Step 3 Independent Firebase Spark &amp; Multi-Tenant Governance · Real Payments Inactive
          </div>
        </div>
      </div>
    </footer>
  );
};
