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
  { id: 'pricing', label: 'Pricing' },
  { id: 'themes', label: 'Themes' },
  { id: 'demo', label: 'Live Demo' },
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
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/90 backdrop-blur-lg border-b border-[#D5C3AA]/80 shadow-[0_4px_20px_-8px_rgba(120,47,64,0.08)]">
      {/* Subtle 24K liquid hairline shimmer along top border */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-[#782F40] via-[#D4AF37] to-[#782F40] opacity-85"
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand Identity */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="group flex items-center gap-2.5 sm:gap-3 text-[#262626] min-w-0 focus-visible:outline-2 focus-visible:outline-[#782F40] rounded-lg py-1"
        >
          <ShagunShriSimplifiedIcon
            variant="dark"
            className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full shadow-xs ring-1 ring-[#B89A5E]/50 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="flex flex-col justify-center min-w-0">
            <span className="font-serif-luxury text-xl min-[375px]:text-2xl sm:text-[27px] font-semibold tracking-tight text-[#782F40] leading-none truncate">
              {BRAND_CONFIG.brandName}
            </span>
            <span className="font-serif-luxury font-semibold italic text-[11px] sm:text-[13px] text-[#9C6A2C] tracking-[0.03em] mt-0.5 leading-snug truncate max-w-[175px] min-[375px]:max-w-[230px] sm:max-w-none lg:hidden xl:block">
              {BRAND_CONFIG.officialTagline}
            </span>
          </div>
        </a>

        {/* Zone 2: Primary Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-6 text-xs xl:text-[13.5px] font-medium text-[#262626]/80"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeTab === item.id ||
              (item.id === 'demo' && activeTab === 'wedding-page');
            return (
              <a
                key={item.id}
                href={
                  item.id === 'home'
                    ? '/'
                    : item.id === 'demo'
                      ? `/w/${activeWedding.slug}`
                      : `/${item.id}`
                }
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id);
                }}
                className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#782F40] font-semibold'
                    : 'hover:text-[#782F40]'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full transition-transform duration-300 origin-left ${
                    isActive
                      ? 'bg-[#782F40] scale-x-100'
                      : 'bg-[#B89A5E]/70 scale-x-0'
                  }`}
                />
              </a>
            );
          })}

          <a
            href="/dashboard"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('dashboard');
            }}
            title={`Host Dashboard — ${activeWedding.coupleNames}`}
            className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
              activeTab === 'dashboard'
                ? 'text-[#782F40] font-semibold'
                : 'hover:text-[#782F40]'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-[#782F40]" />
            <span>Dashboard</span>
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full transition-transform duration-300 origin-left ${
                activeTab === 'dashboard' ? 'bg-[#782F40] scale-x-100' : 'scale-x-0'
              }`}
            />
          </a>

          <a
            href="/super-admin"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('super-admin');
            }}
            className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
              activeTab === 'super-admin'
                ? 'text-[#782F40] font-semibold'
                : 'hover:text-[#782F40]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#782F40]" />
            <span>Admin</span>
          </a>

          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('login');
            }}
            className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'login'
                ? 'text-[#782F40] font-semibold'
                : 'hover:text-[#782F40]'
            }`}
          >
            {isAuthenticated && user ? 'Account' : 'Login'}
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('create')}
            className="shagun-liquid-sheen-target hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs sm:text-[13px] font-semibold text-[#FAF7F2] bg-[#782F40] hover:bg-[#5E2331] rounded-lg border border-[#B89A5E]/50 shadow-[0_6px_16px_-6px_rgba(120,47,64,0.45)] transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            Create Celebration Page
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
        <div className="shagun-anim-fade-in lg:hidden bg-[#FAF7F2] border-b border-[#E4D5C3] px-4 pt-3 pb-6 space-y-1.5">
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
            <span>Host Dashboard ({activeWedding.coupleNames})</span>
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
            <span>Super Admin Panel</span>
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
              className="shagun-liquid-sheen-target w-full py-3 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-[#FAF7F2] text-sm font-semibold text-center transition-colors cursor-pointer"
            >
              Create Celebration Page
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
