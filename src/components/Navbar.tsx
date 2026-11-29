import React, { useState } from 'react';
import { Menu, X, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { AppRouteTab } from '../data/seoRoutes';
import { BRAND_CONFIG } from '../config/brandConfig';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { ShagunShriSimplifiedIcon } from './ShagunShriLogo';

export const ShagunlyLogoMark: React.FC<{
  className?: string;
  variant?: 'light' | 'dark' | 'transparent';
}> = ({ className = 'w-9 h-9', variant = 'light' }) => (
  <ShagunShriSimplifiedIcon className={className} variant={variant} />
);

interface NavbarProps {
  activeTab: AppRouteTab;
  onNavigate: (tab: AppRouteTab) => void;
}

const NAV_ITEMS: Array<{ id: AppRouteTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'pricing', label: 'Memberships & Pricing' },
  { id: 'themes', label: 'Celebration Themes' },
  { id: 'demo', label: 'View Demo' },
  { id: 'faqs', label: 'FAQs' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const { activeWedding } = useTenant();

  const handleNavClick = (tab: AppRouteTab) => {
    onNavigate(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#D5C3AA] shadow-[0_2px_8px_rgba(120,47,64,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-19 flex items-center justify-between gap-6">
        {/* Zone 1: ShagunShri Circular Logo & Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="flex items-center gap-3.5 sm:gap-4 text-[#262626] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#782F40] rounded-lg py-1"
        >
          <ShagunShriSimplifiedIcon
            variant="dark"
            className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full shadow-xs ring-1 ring-[#B89A5E]/45"
          />
          <div className="flex flex-col justify-center">
            <span className="font-serif-luxury text-2xl sm:text-[29px] font-semibold tracking-tight text-[#782F40] leading-none">
              {BRAND_CONFIG.brandName}
            </span>
            <span className="font-serif-luxury font-semibold italic text-[13.5px] sm:text-[14px] text-[#9C6A2C] tracking-[0.03em] mt-1 leading-snug">
              {BRAND_CONFIG.officialTagline}
            </span>
          </div>
        </a>

        {/* Zone 2: Primary Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#262626]/80"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeTab === item.id ||
              (item.id === 'demo' && activeTab === 'wedding-page');
            return (
              <a
                key={item.id}
                href={item.id === 'home' ? '/' : item.id === 'demo' ? `/w/${activeWedding.slug}` : `/${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id);
                }}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'text-[#782F40] font-semibold border-[#782F40]'
                    : 'border-transparent hover:text-[#782F40] hover:border-[#B89A5E]/50'
                }`}
              >
                {item.label}
              </a>
            );
          })}

          <a
            href="/dashboard"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('dashboard');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 inline-flex items-center gap-1.5 ${
              activeTab === 'dashboard'
                ? 'text-[#782F40] font-semibold border-[#782F40]'
                : 'border-transparent hover:text-[#782F40] hover:border-[#B89A5E]/50'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-[#782F40]" />
            <span>Dashboard ({activeWedding.coupleNames})</span>
          </a>

          <a
            href="/super-admin"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('super-admin');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 inline-flex items-center gap-1 ${
              activeTab === 'super-admin'
                ? 'text-[#782F40] font-semibold border-[#782F40]'
                : 'border-transparent hover:text-[#782F40] hover:border-[#B89A5E]/50'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#782F40]" />
            <span>Super Admin</span>
          </a>

          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('login');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
              activeTab === 'login'
                ? 'text-[#782F40] font-semibold border-[#782F40]'
                : 'border-transparent hover:text-[#782F40] hover:border-[#B89A5E]/50'
            }`}
          >
            {isAuthenticated && user ? 'Switch Account' : 'Login'}
          </a>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('create')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FAF7F2] bg-[#782F40] hover:bg-[#5E2331] rounded-lg border border-[#B89A5E]/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Create Your Wedding Page
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2.5 rounded-lg border border-[#E4D5C3] text-[#262626] hover:bg-[#E4D5C3]/30 transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#FAF7F2] border-b border-[#E4D5C3] px-4 pt-3 pb-6 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeTab === item.id ||
              (item.id === 'demo' && activeTab === 'wedding-page');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center justify-between ${
                  isActive
                    ? 'bg-[#782F40]/10 text-[#782F40] font-semibold'
                    : 'text-[#262626] hover:bg-[#E4D5C3]/30'
                }`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center justify-between ${
              activeTab === 'dashboard'
                ? 'bg-[#782F40]/10 text-[#782F40] font-semibold'
                : 'text-[#262626] hover:bg-[#E4D5C3]/30'
            }`}
          >
            <span>Couple Dashboard ({activeWedding.coupleNames})</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('super-admin')}
            className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center justify-between ${
              activeTab === 'super-admin'
                ? 'bg-[#782F40]/10 text-[#782F40] font-semibold'
                : 'text-[#262626] hover:bg-[#E4D5C3]/30'
            }`}
          >
            <span>Super Admin Panel (/super-admin)</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('login')}
            className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center justify-between ${
              activeTab === 'login'
                ? 'bg-[#782F40]/10 text-[#782F40] font-semibold'
                : 'text-[#262626] hover:bg-[#E4D5C3]/30'
            }`}
          >
            <span>{isAuthenticated && user ? `Switch Account (${user.coupleNames})` : 'Login'}</span>
          </button>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleNavClick('create')}
              className="w-full py-3 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-sm font-semibold text-center transition-colors cursor-pointer"
            >
              Create Your Wedding Page
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
