/**
 * Shagunly Frontend API Service Architecture (Step 1 — Isolated Demonstration Mode)
 *
 * Provides typed client helpers for Shagunly demonstration endpoints.
 * Completely disconnected from Cotton Nest Firestore and backend collections.
 */

import {
  DemoWeddingData,
  FaqItem,
  INITIAL_AARAV_ANANYA_DEMO,
  SHAGUNLY_FAQS,
  WEDDING_THEMES,
  WeddingThemeSpec,
} from '../data/shagunlyData';

export interface ShagunlyPlatformConfig {
  brand: string;
  mode: 'step1-isolated-demo';
  firebaseConnected: boolean;
  cloudinaryConnected: boolean;
  paymentsActive: boolean;
  defaultServiceFeePercent: number;
  appUrl: string;
}

export async function getShagunlyConfigApi(): Promise<ShagunlyPlatformConfig> {
  try {
    const res = await fetch('/api/config');
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback in offline mode
  }
  return {
    brand: 'Shagunly',
    mode: 'step1-isolated-demo',
    firebaseConnected: false,
    cloudinaryConnected: false,
    paymentsActive: false,
    defaultServiceFeePercent: 3,
    appUrl: '',
  };
}

export async function getDemoWeddingApi(): Promise<DemoWeddingData> {
  try {
    const res = await fetch('/api/demo-wedding');
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback to local isolated demo data
  }
  return INITIAL_AARAV_ANANYA_DEMO;
}

export async function getWeddingThemesApi(): Promise<WeddingThemeSpec[]> {
  try {
    const res = await fetch('/api/themes');
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback to local themes
  }
  return WEDDING_THEMES;
}

export async function getShagunlyFaqsApi(): Promise<FaqItem[]> {
  try {
    const res = await fetch('/api/faqs');
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback to local FAQs
  }
  return SHAGUNLY_FAQS;
}
