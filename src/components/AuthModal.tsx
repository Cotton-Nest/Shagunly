import React, { useState } from 'react';
import {
  ArrowRight,
  LogOut,
  Sparkles,
  Info,
  LayoutDashboard,
  ExternalLink,
  Users,
  ShieldCheck,
  Mail,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { resolveWeddingTheme } from '../data/shagunlyData';
import { SHAGUNLY_FIREBASE_PROJECT_ID } from '../firebase';
import { BRAND_CONFIG } from '../config/brandConfig';
import { ShagunShriCircularLogo } from './ShagunShriLogo';

interface LoginViewProps {
  onNavigateToStudio: () => void;
  onNavigateToDemo: (slug?: string) => void;
  onNavigateToDashboard?: () => void;
  onNavigateToSuperAdmin?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onNavigateToStudio,
  onNavigateToDemo,
  onNavigateToDashboard,
  onNavigateToSuperAdmin,
}) => {
  const {
    user,
    isAuthenticated,
    isSuperAdmin,
    isLoading,
    authError,
    authNotice,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendVerificationEmail,
    resetPasswordForEmail,
    loginDemoCouple,
    loginAuthorizedSuperAdminTestAccount,
    logout,
  } = useAuth();
  const { weddings, setActiveWeddingById } = useTenant();

  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [coupleNamesInput, setCoupleNamesInput] = useState('');

  const handleSelectAndSignInTenant = (weddingId: string) => {
    const found = weddings.find((w) => w.id === weddingId);
    if (!found) return;
    setActiveWeddingById(weddingId);
    loginDemoCouple(
      found.ownerEmail,
      found.coupleNames,
      found.id,
      found.slug,
      found.weddingDate,
      found.city,
      found.themeId
    );
  };

  const handleFirebaseEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'register') {
      const profile = await registerWithEmail(
        emailInput,
        passwordInput,
        coupleNamesInput || 'Newlywed Couple'
      );
      if (profile && onNavigateToDashboard) {
        onNavigateToDashboard();
      }
    } else {
      const profile = await signInWithEmail(emailInput, passwordInput);
      if (profile && onNavigateToDashboard) {
        onNavigateToDashboard();
      }
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-[#E4D5C3] p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <ShagunShriCircularLogo
            variant="light"
            className="w-20 h-20 shrink-0 rounded-full ring-1 ring-[#9C6A2C]/30 shadow-xs"
          />
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#782F40] flex items-center gap-2 flex-wrap">
              <span>{BRAND_CONFIG.brandName} · Independent Firebase Authentication &amp; Multi-Tenant RBAC</span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px]">
                Project: {SHAGUNLY_FIREBASE_PROJECT_ID}
              </span>
            </div>
            <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#782F40]">
              {isAuthenticated && user
                ? `Active Session: ${user.coupleNames} (${user.role})`
                : `Sign In to ${BRAND_CONFIG.brandName}`}
            </h1>
            <p className="font-serif-luxury font-semibold italic text-[19px] text-[#9C6A2C] tracking-[0.025em]">
              {BRAND_CONFIG.officialTagline}
            </p>
            <p className="text-sm text-[#262626]/75 leading-relaxed">
              Authenticate with live Firebase Authentication (Google Sign-In or Email &amp; Password),
              or test multi-tenant isolation using our three pre-seeded fictional couple accounts and
              one authorized Super Admin test account.
            </p>
          </div>
        </div>

        {authError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
            {authError}
          </div>
        )}

        {authNotice && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
            {authNotice}
          </div>
        )}

        {/* Live Firebase Authentication Panel */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3]">
          <div className="space-y-4">
            <h2 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Firebase Authentication (Live Spark Project)
            </h2>
            <p className="text-xs text-[#262626]/75 leading-relaxed">
              Connected to {BRAND_CONFIG.brandName}’s independent Firebase Spark project with zero external
              credential reuse. Supports Google Sign-In, Email/Password registration, email
              verification, and password reset.
            </p>

            <button
              type="button"
              disabled={isLoading}
              onClick={async () => {
                const p = await signInWithGoogle();
                if (p && onNavigateToDashboard) onNavigateToDashboard();
              }}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-[#EFE8DC] border border-[#D8CFC0] text-xs font-semibold text-[#262626] flex items-center justify-center gap-2 transition cursor-pointer shadow-2xs"
            >
              <Sparkles className="w-4 h-4 text-[#782F40]" />
              <span>Continue with Google Sign-In (Firebase Auth)</span>
            </button>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void sendVerificationEmail()}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-medium text-[#782F40] hover:bg-[#EFE8DC] cursor-pointer inline-flex items-center gap-1"
              >
                <Mail className="w-3 h-3" />
                Send Email Verification
              </button>
              <button
                type="button"
                onClick={() => void resetPasswordForEmail(emailInput || user?.email || '')}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-medium text-[#262626] hover:bg-[#EFE8DC] cursor-pointer inline-flex items-center gap-1"
              >
                <KeyRound className="w-3 h-3" />
                Send Password Reset Email
              </button>
            </div>
          </div>

          <form onSubmit={handleFirebaseEmailSubmit} className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setAuthMode('signin')}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-[#782F40] text-white'
                    : 'bg-white border border-[#E4D5C3] text-[#262626]'
                }`}
              >
                Email Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-[#782F40] text-white'
                    : 'bg-white border border-[#E4D5C3] text-[#262626]'
                }`}
              >
                Register New Account
              </button>
            </div>

            {authMode === 'register' && (
              <input
                type="text"
                required
                value={coupleNamesInput}
                onChange={(e) => setCoupleNamesInput(e.target.value)}
                placeholder="Couple Names (e.g. Kabir & Naina)"
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
              />
            )}

            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Email address"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
            />

            <input
              type="password"
              required
              minLength={6}
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Password (min 6 characters)"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
            />

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
            >
              {authMode === 'register'
                ? 'Register with Firebase Email & Password'
                : 'Sign In with Firebase Email & Password'}
            </button>
          </form>
        </div>

        {/* Non-Production Dev Sandbox Admin & Fictional Couple Accounts */}
        {import.meta.env.DEV && (
          <>
            <div className="p-5 rounded-2xl bg-[#1A1417] text-[#F5EFE6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#E9D7B9]" />
                  <span className="text-xs uppercase tracking-wider font-semibold text-[#E9D7B9]">
                    Non-Production Dev Sandbox Reviewer Account
                  </span>
                </div>
                <div className="font-serif-luxury text-2xl font-bold text-white">
                  {BRAND_CONFIG.brandName} Dev Sandbox Reviewer (Disabled in Production)
                </div>
                <p className="text-xs text-[#C7B9BC]">
                  Issues a short-lived signed dev-only token for the 15-section{' '}
                  <code>/super-admin</code> preview. Production <code>/super-admin</code> requires
                  verified Google Sign-In.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const profile = await loginAuthorizedSuperAdminTestAccount();
                    if (profile && onNavigateToSuperAdmin) onNavigateToSuperAdmin();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#782F40] hover:bg-[#91394E] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Open Dev /super-admin Preview</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#262626]">
                <Users className="w-4 h-4 text-[#782F40]" />
                <span>
                  Dev Sandbox Couple Fixtures ({weddings.length} Isolated Seeded Websites):
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {weddings.map((w) => {
                  const isCurrent =
                    !isSuperAdmin && (user?.weddingId === w.id || user?.slug === w.slug);
                  const theme = resolveWeddingTheme(w.themeId);

                  return (
                    <div
                      key={w.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        isCurrent
                          ? 'border-[#782F40] bg-[#782F40]/5'
                          : 'border-[#E4D5C3] bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif-luxury text-2xl font-bold text-[#262626]">
                            {w.coupleNames}
                          </span>
                          <code className="px-2 py-0.5 rounded bg-white border border-[#E4D5C3] text-xs font-mono font-bold text-[#782F40]">
                            /w/{w.slug}
                          </code>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
                              Active Couple Session ✓
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#262626]/70">
                          {w.weddingDate} · {w.city} · Theme: <strong>{theme.name}</strong> ·{' '}
                          {w.wishlist.length} Wishlist Goals
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectAndSignInTenant(w.id!);
                            if (onNavigateToDashboard) onNavigateToDashboard();
                          }}
                          className="px-3.5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5 text-[#E4D5C3]" />
                          <span>Open Couple Dashboard</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectAndSignInTenant(w.id!);
                            onNavigateToDemo(w.slug);
                          }}
                          className="px-3 py-2 rounded-lg bg-white hover:bg-[#E4D5C3]/30 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer inline-flex items-center gap-1"
                        >
                          <span>View /w/{w.slug}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {isAuthenticated && user && (
          <div className="pt-4 border-t border-[#E4D5C3] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {onNavigateToDashboard && (
                <button
                  type="button"
                  onClick={onNavigateToDashboard}
                  className="py-2.5 px-5 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-2"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#B89A5E]" />
                  <span>Go to Couple Dashboard</span>
                </button>
              )}
              <button
                type="button"
                onClick={onNavigateToStudio}
                className="py-2.5 px-4 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/35 text-[#262626] border border-[#E4D5C3] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Onboard New Couple (10-Step Wizard)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#782F40] hover:underline cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out Session</span>
            </button>
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/75 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#782F40] shrink-0 mt-0.5" />
          <span>
            {BRAND_CONFIG.brandName} Security Architecture: Connected to independent Firebase Spark project (
            <code>{SHAGUNLY_FIREBASE_PROJECT_ID}</code>). Firestore multi-tenant rules strictly
            isolate private user records from public <code>/w/couple-slug</code> projections.
          </span>
        </div>
      </div>
    </section>
  );
};
