import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';

/**
 * Shagunly Multi-Tenant RBAC & Firebase Authentication Context (Step 3)
 *
 * Implements:
 * - Live Firebase Authentication (Google Sign-In, Email/Password, Email Verification, Password Reset)
 * - Persistent RBAC roles:
 *   `platform_owner` | `platform_admin` | `wedding_owner` | `wedding_co_owner` | `public_guest`
 * - Server-authoritative Super Admin verification (`/api/admin/verify` + Firestore `/admins/{uid}`)
 * - Pre-seeded demonstration test accounts (3 fictional couple accounts + 1 authorized Super Admin test account)
 */

export type ShagunlyRole =
  | 'platform_owner'
  | 'platform_admin'
  | 'wedding_owner'
  | 'wedding_co_owner'
  | 'public_guest';

export interface AdminPermissions {
  manageCouples: boolean;
  manageWebsites: boolean;
  viewTransactions: boolean;
  manageCommission: boolean;
  viewRevenueReports: boolean;
  manageKyc: boolean;
  manageThemes: boolean;
  manageSettings: boolean;
  manageAdmins: boolean;
}

export const FULL_OWNER_PERMISSIONS: AdminPermissions = {
  manageCouples: true,
  manageWebsites: true,
  viewTransactions: true,
  manageCommission: true,
  viewRevenueReports: true,
  manageKyc: true,
  manageThemes: true,
  manageSettings: true,
  manageAdmins: true,
};

export interface UserProfile {
  id: string;
  weddingId: string;
  slug: string;
  coupleNames: string;
  email: string;
  role: ShagunlyRole;
  accountStatus: 'active' | 'suspended';
  emailVerified: boolean;
  weddingDate?: string;
  weddingCity?: string;
  themeId?: string;
  isDemoSession: boolean;
  firebaseAuthActive?: boolean;
  serverAdminVerified?: boolean;
  devSandboxAdminVerified?: boolean;
  demoSandboxToken?: string;
  adminPermissions?: AdminPermissions;
}

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isPlatformOwner: boolean;
  isLoading: boolean;
  authError: string | null;
  authNotice: string | null;
  clearAuthError: () => void;
  clearAuthNotice: () => void;
  signInWithGoogle: () => Promise<UserProfile | null>;
  signInWithEmail: (email: string, password: string) => Promise<UserProfile | null>;
  registerWithEmail: (
    email: string,
    password: string,
    coupleNames: string,
    weddingId?: string,
    slug?: string
  ) => Promise<UserProfile | null>;
  sendVerificationEmail: () => Promise<boolean>;
  resetPasswordForEmail: (email: string) => Promise<boolean>;
  loginDemoCouple: (
    email?: string,
    coupleNames?: string,
    weddingId?: string,
    slug?: string,
    weddingDate?: string,
    weddingCity?: string,
    themeId?: string
  ) => UserProfile;
  loginAuthorizedSuperAdminTestAccount: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  updateCoupleProfile: (data: Partial<UserProfile>) => void;
}

const STORAGE_KEY = 'shagunly_demo_couple_session_v3';

const DEFAULT_DEMO_COUPLE: UserProfile = {
  id: 'user_aarav_ananya',
  weddingId: 'wedding_aarav_ananya',
  slug: 'aarav-ananya',
  coupleNames: 'Aarav & Ananya',
  email: 'aarav.ananya@demo.shagunly.in',
  role: 'wedding_owner',
  accountStatus: 'active',
  emailVerified: true,
  weddingDate: '14 February 2027',
  weddingCity: 'Udaipur, Rajasthan',
  themeId: 'royal-heritage',
  isDemoSession: true,
  firebaseAuthActive: false,
  serverAdminVerified: false,
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function verifyServerAdminAuthorization(
  idToken: string
): Promise<{ authorized: boolean; role: ShagunlyRole }> {
  if (!idToken) {
    return { authorized: false, role: 'wedding_owner' };
  }
  try {
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      return { authorized: false, role: 'wedding_owner' };
    }
    const data = await res.json();
    if (data.authorized && (data.role === 'platform_owner' || data.role === 'platform_admin')) {
      return { authorized: true, role: data.role };
    }
  } catch {
    // Fallback if offline
  }
  return { authorized: false, role: 'wedding_owner' };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      // Purge any legacy Cotton Nest localStorage keys
      localStorage.removeItem('cotton_nest_user_session');
      localStorage.removeItem('cotton_nest_google_accounts');
      localStorage.removeItem('cotton_nest_owner_mode');
      localStorage.removeItem('cotton_nest_pwa_installed');

      const stored = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as UserProfile;
        // Demo sessions are strictly prohibited outside explicit non-production dev mode
        if (parsed.isDemoSession && !import.meta.env.DEV) {
          sessionStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(STORAGE_KEY);
          return null;
        }
        // Never trust persisted admin flags without fresh server/Firebase verification
        parsed.serverAdminVerified = false;
        parsed.devSandboxAdminVerified = false;
        if (parsed.role === 'platform_owner' || parsed.role === 'platform_admin') {
          parsed.role = 'wedding_owner';
        }
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return import.meta.env?.DEV ? DEFAULT_DEMO_COUPLE : null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const clearAuthError = () => setAuthError(null);
  const clearAuthNotice = () => setAuthNotice(null);

  const persistProfile = (profile: UserProfile | null) => {
    setUser(profile);
    try {
      if (profile) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  };

  // Listen to live Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return;
      try {
        const email = (fbUser.email || '').toLowerCase();
        const idToken = await fbUser.getIdToken();
        const serverCheck = await verifyServerAdminAuthorization(idToken);

        // Check Firestore /admins/{uid} and /users/{uid}
        let role: ShagunlyRole = serverCheck.authorized ? serverCheck.role : 'wedding_owner';
        let permissions: AdminPermissions | undefined = serverCheck.authorized
          ? FULL_OWNER_PERMISSIONS
          : undefined;

        try {
          const adminDoc = await getDoc(doc(db, 'admins', fbUser.uid));
          if (adminDoc.exists()) {
            const adminData = adminDoc.data();
            if (adminData.role === 'platform_owner' || adminData.role === 'platform_admin') {
              role = adminData.role;
              permissions = FULL_OWNER_PERMISSIONS;
            }
          } else if (serverCheck.authorized && fbUser.emailVerified) {
            // Bootstrap verified platform owner into Firestore /admins/{uid}
            await setDoc(doc(db, 'admins', fbUser.uid), {
              id: fbUser.uid,
              email,
              role: serverCheck.role,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
          }
        } catch {
          // non-admin or initial load
        }

        let primaryWeddingId = 'wedding_aarav_ananya';
        let coupleNames = fbUser.displayName || 'Aarav & Ananya';
        let slug = 'aarav-ananya';

        try {
          const userDocRef = doc(db, 'users', fbUser.uid);
          const userSnap = await getDoc(userDocRef);
          if (userSnap.exists()) {
            const uData = userSnap.data();
            if (uData.primaryWeddingId) primaryWeddingId = uData.primaryWeddingId;
            if (uData.displayName) coupleNames = uData.displayName;
          } else if (fbUser.emailVerified) {
            await setDoc(userDocRef, {
              id: fbUser.uid,
              email,
              displayName: coupleNames,
              role: 'wedding_owner',
              accountStatus: 'active',
              emailVerified: fbUser.emailVerified,
              primaryWeddingId,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
          }
        } catch {
          // ignore if email not yet verified for Firestore user doc creation
        }

        const profile: UserProfile = {
          id: fbUser.uid,
          weddingId: primaryWeddingId,
          slug,
          coupleNames,
          email,
          role,
          accountStatus: 'active',
          emailVerified: fbUser.emailVerified,
          weddingDate: '14 February 2027',
          weddingCity: 'Udaipur, Rajasthan',
          themeId: 'royal-heritage',
          isDemoSession: false,
          firebaseAuthActive: true,
          serverAdminVerified: role === 'platform_owner' || role === 'platform_admin',
          adminPermissions: permissions,
        };
        persistProfile(profile);
      } catch (err) {
        console.warn('Firebase Auth state sync warning:', err);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (): Promise<UserProfile | null> => {
    setIsLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      const email = (fbUser.email || '').toLowerCase();
      const idToken = await fbUser.getIdToken();
      const serverCheck = await verifyServerAdminAuthorization(idToken);
      const role: ShagunlyRole = serverCheck.authorized ? serverCheck.role : 'wedding_owner';

      const profile: UserProfile = {
        id: fbUser.uid,
        weddingId: 'wedding_aarav_ananya',
        slug: 'aarav-ananya',
        coupleNames: fbUser.displayName || 'Aarav & Ananya',
        email,
        role,
        accountStatus: 'active',
        emailVerified: fbUser.emailVerified,
        weddingDate: '14 February 2027',
        weddingCity: 'Udaipur, Rajasthan',
        themeId: 'royal-heritage',
        isDemoSession: false,
        firebaseAuthActive: true,
        serverAdminVerified: serverCheck.authorized,
        adminPermissions: serverCheck.authorized ? FULL_OWNER_PERMISSIONS : undefined,
      };
      persistProfile(profile);
      setAuthNotice(`Signed in with Google as ${email}`);
      return profile;
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Google Sign-In could not be completed.';
      const currentHost =
        typeof window !== 'undefined' ? window.location.hostname : 'your-vercel-domain.vercel.app';
      if (rawMsg.includes('auth/unauthorized-domain')) {
        setAuthError(
          `Google Sign-In domain authorization required: Add "${currentHost}" to Firebase Console → Authentication → Settings → Authorized domains for project "gen-lang-client-0838797128".`
        );
      } else {
        setAuthError(rawMsg);
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<UserProfile | null> => {
    setIsLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const fbUser = cred.user;
      const idToken = await fbUser.getIdToken();
      const serverCheck = await verifyServerAdminAuthorization(idToken);

      const profile: UserProfile = {
        id: fbUser.uid,
        weddingId: 'wedding_aarav_ananya',
        slug: 'aarav-ananya',
        coupleNames: fbUser.displayName || 'Aarav & Ananya',
        email: cleanEmail,
        role: serverCheck.authorized ? serverCheck.role : 'wedding_owner',
        accountStatus: 'active',
        emailVerified: fbUser.emailVerified,
        weddingDate: '14 February 2027',
        weddingCity: 'Udaipur, Rajasthan',
        themeId: 'royal-heritage',
        isDemoSession: false,
        firebaseAuthActive: true,
        serverAdminVerified: serverCheck.authorized,
        adminPermissions: serverCheck.authorized ? FULL_OWNER_PERMISSIONS : undefined,
      };
      persistProfile(profile);
      return profile;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Email Sign-In failed.';
      setAuthError(msg);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    coupleNames: string,
    weddingId = 'wedding_aarav_ananya',
    slug = 'aarav-ananya'
  ): Promise<UserProfile | null> => {
    setIsLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const fbUser = cred.user;
      if (coupleNames) {
        await firebaseUpdateProfile(fbUser, { displayName: coupleNames });
      }
      await sendEmailVerification(fbUser);

      const profile: UserProfile = {
        id: fbUser.uid,
        weddingId,
        slug,
        coupleNames: coupleNames || 'Newlywed Couple',
        email: cleanEmail,
        role: 'wedding_owner',
        accountStatus: 'active',
        emailVerified: fbUser.emailVerified,
        isDemoSession: false,
        firebaseAuthActive: true,
        serverAdminVerified: false,
      };
      persistProfile(profile);
      setAuthNotice(`Account created! A verification email has been sent to ${cleanEmail}.`);
      return profile;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Account registration failed.';
      setAuthError(msg);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const sendVerificationEmail = async (): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      if (auth.currentUser) {
        await sendEmailVerification(auth.currentUser);
        setAuthNotice('Verification email sent via Firebase Authentication.');
        return true;
      }
      setAuthNotice('Verification email simulated for demonstration account.');
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not send verification email.');
      return false;
    }
  };

  const resetPasswordForEmail = async (email: string): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        setAuthError('Please enter your registered email address first.');
        return false;
      }
      await sendPasswordResetEmail(auth, cleanEmail);
      setAuthNotice(`Password reset link dispatched to ${cleanEmail}.`);
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to send password reset email.');
      return false;
    }
  };

  const loginDemoCouple = (
    email?: string,
    coupleNames?: string,
    weddingId?: string,
    slug?: string,
    weddingDate?: string,
    weddingCity?: string,
    themeId?: string
  ): UserProfile => {
    if (!import.meta.env.DEV || auth.currentUser) {
      setAuthError(
        !import.meta.env.DEV
          ? 'Demonstration couple login is strictly disabled in production.'
          : 'Sign out of your genuine Firebase account before switching to a demonstration fixture.'
      );
      return user || DEFAULT_DEMO_COUPLE;
    }

    const cleanNames = (coupleNames || '').trim() || DEFAULT_DEMO_COUPLE.coupleNames;
    const cleanEmail = (email || '').trim().toLowerCase() || DEFAULT_DEMO_COUPLE.email;

    const profile: UserProfile = {
      id: `user_${(slug || cleanNames).toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      weddingId: weddingId || DEFAULT_DEMO_COUPLE.weddingId,
      slug: slug || DEFAULT_DEMO_COUPLE.slug,
      coupleNames: cleanNames,
      email: cleanEmail,
      role: 'wedding_owner',
      accountStatus: 'active',
      emailVerified: true,
      weddingDate: weddingDate || DEFAULT_DEMO_COUPLE.weddingDate,
      weddingCity: weddingCity || DEFAULT_DEMO_COUPLE.weddingCity,
      themeId: themeId || DEFAULT_DEMO_COUPLE.themeId,
      isDemoSession: true,
      firebaseAuthActive: false,
      serverAdminVerified: false,
      devSandboxAdminVerified: false,
    };

    persistProfile(profile);
    return profile;
  };

  // Isolated Non-Production Dev Sandbox Reviewer Account (never elevates Firebase/Production Super Admin)
  const loginAuthorizedSuperAdminTestAccount = async (): Promise<UserProfile | null> => {
    if (!import.meta.env.DEV) {
      setAuthError(
        'Demonstration Super Admin access is strictly disabled in production. Sign in with an authorised Google Admin account.'
      );
      return null;
    }
    setIsLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/demo/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona: 'dev_super_admin',
          weddingId: 'wedding_aarav_ananya',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Dev sandbox session server rejected administrative preview.');
        return null;
      }
      const adminProfile: UserProfile = {
        id: 'dev_sandbox_reviewer',
        weddingId: 'wedding_aarav_ananya',
        slug: 'aarav-ananya',
        coupleNames: 'ShagunShri Dev Sandbox Reviewer',
        email: data.actorEmail || 'sandbox.reviewer@demo.shagunly.in',
        role: 'platform_admin',
        accountStatus: 'active',
        emailVerified: true,
        weddingDate: '14 February 2027',
        weddingCity: 'Mumbai, Maharashtra',
        themeId: 'royal-heritage',
        isDemoSession: true,
        firebaseAuthActive: false,
        serverAdminVerified: false,
        devSandboxAdminVerified: true,
        demoSandboxToken: String(data.token),
        adminPermissions: FULL_OWNER_PERMISSIONS,
      };
      persistProfile(adminProfile);
      setAuthNotice('Authenticated in Non-Production Dev Sandbox Review Mode.');
      return adminProfile;
    } catch {
      setAuthError('Unable to reach backend /api/demo/session for dev sandbox review.');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
    } catch {
      // ignore signOut errors
    }
    persistProfile(null);
    setAuthError(null);
    setAuthNotice(null);
  };

  const updateCoupleProfile = (data: Partial<UserProfile>) => {
    setUser((prev) => {
      const base = prev || (import.meta.env.DEV ? DEFAULT_DEMO_COUPLE : null);
      if (!base) return null;
      // Prevent client-side privilege escalation via updateCoupleProfile
      const {
        role: _ignoreRole,
        serverAdminVerified: _ignoreAdmin,
        devSandboxAdminVerified: _ignoreDevAdmin,
        demoSandboxToken: _ignoreDemoToken,
        firebaseAuthActive: _ignoreFbActive,
        ...safeData
      } = data;
      const updated = { ...base, ...safeData };
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const isSuperAdmin = Boolean(
    user &&
      ((user.firebaseAuthActive &&
        user.serverAdminVerified &&
        (user.role === 'platform_owner' || user.role === 'platform_admin')) ||
        (import.meta.env.DEV &&
          user.isDemoSession &&
          user.devSandboxAdminVerified &&
          Boolean(user.demoSandboxToken) &&
          (user.role === 'platform_owner' || user.role === 'platform_admin')))
  );

  const isPlatformOwner = Boolean(
    user && user.firebaseAuthActive && user.serverAdminVerified && user.role === 'platform_owner'
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isSuperAdmin,
        isPlatformOwner,
        isLoading,
        authError,
        authNotice,
        clearAuthError,
        clearAuthNotice,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendVerificationEmail,
        resetPasswordForEmail,
        loginDemoCouple,
        loginAuthorizedSuperAdminTestAccount,
        logout,
        updateCoupleProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
