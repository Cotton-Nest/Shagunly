import React, { useState } from 'react';
import { Menu, X, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { AppRouteTab } from '../data/seoRoutes';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';

export const ShagunlyLogoMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="60" height="60" rx="16" fill="#782F40" />
    <rect x="5.5" y="5.5" width="53" height="53" rx="13" stroke="#B89A5E" strokeWidth="1.5" />
    {/* Minimal Wedding Arch */}
    <path
      d="M19 25C19 17.8203 24.8203 12 32 12C39.1797 12 45 17.8203 45 25"
      stroke="#E4D5C3"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    {/* Heart & Gift Ribbon Motif */}
    <path
      d="M32 48C32 48 18 38.6 18 28.5C18 24.1 21.5 20.8 25.7 20.8C28.4 20.8 30.8 22.3 32 24.5C33.2 22.3 35.6 20.8 38.3 20.8C42.5 20.8 46 24.1 46 28.5C46 38.6 32 48 32 48Z"
      fill="#FAF7F2"
      stroke="#B89A5E"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M32 24.5V47" stroke="#782F40" strokeWidth="1.75" strokeLinecap="round" />
    <path d="M19.5 33H44.5" stroke="#782F40" strokeWidth="1.75" strokeLinecap="round" />
    <path
      d="M32 33C29.5 29.8 26 29.2 25.4 31.4C24.8 33.6 28.8 33.9 32 33Z"
      fill="#B89A5E"
    />
    <path
      d="M32 33C34.5 29.8 38 29.2 38.6 31.4C39.2 33.6 35.2 33.9 32 33Z"
      fill="#B89A5E"
    />
  </svg>
);

interface NavbarProps {
  activeTab: AppRouteTab;
  onNavigate: (tab: AppRouteTab) => void;
}

const NAV_ITEMS: Array<{ id: AppRouteTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'themes', label: 'Wedding Themes' },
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
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E4D5C3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="flex items-center gap-2.5 text-[#262626] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#782F40] rounded-lg"
        >
          <ShagunlyLogoMark className="w-9 h-9 shrink-0" />
          <span className="font-serif-luxury text-2xl sm:text-[28px] font-bold tracking-tight text-[#782F40]">
            Shagunly
          </span>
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
