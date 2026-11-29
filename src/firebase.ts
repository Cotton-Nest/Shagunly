import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

/**
 * Shagunly Independent Firebase Spark Architecture (Step 3)
 *
 * CRITICAL ISOLATION:
 * - Connected to the dedicated Shagunly Firestore Database:
 *   `ai-studio-shugunly-2c225eb2-965b-40b1-9f37-63b5c34d431a`
 * - Zero reuse of Cotton Nest credentials, domains, or storage.
 */

const envApiKey = (import.meta.env?.VITE_SHAGUNLY_FIREBASE_API_KEY || '').trim();
const envAuthDomain = (import.meta.env?.VITE_SHAGUNLY_FIREBASE_AUTH_DOMAIN || '').trim();
const envProjectId = (import.meta.env?.VITE_SHAGUNLY_FIREBASE_PROJECT_ID || '').trim();
const envAppId = (import.meta.env?.VITE_SHAGUNLY_FIREBASE_APP_ID || '').trim();
const envDatabaseId = (import.meta.env?.VITE_SHAGUNLY_FIRESTORE_DATABASE_ID || '').trim();
const envMessagingSenderId = (
  import.meta.env?.VITE_SHAGUNLY_FIREBASE_MESSAGING_SENDER_ID || ''
).trim();

const resolvedFirebaseConfig = {
  ...firebaseConfig,
  apiKey: envApiKey || firebaseConfig.apiKey,
  authDomain: envAuthDomain || firebaseConfig.authDomain,
  projectId: envProjectId || firebaseConfig.projectId,
  appId: envAppId || firebaseConfig.appId,
  messagingSenderId: envMessagingSenderId || firebaseConfig.messagingSenderId,
};

const resolvedFirestoreDatabaseId = envDatabaseId || firebaseConfig.firestoreDatabaseId;

const app = initializeApp(resolvedFirebaseConfig);
export const db = getFirestore(app, resolvedFirestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_ENABLED = true;
export const SHAGUNLY_FIREBASE_PROJECT_ID = resolvedFirebaseConfig.projectId;
export const SHAGUNLY_FIRESTORE_DB_ID = resolvedFirestoreDatabaseId;

setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence restriction in cross-origin preview frames
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Other errors (e.g. non-existent doc when online) confirm active server reachability
    return true;
  }
}

void testConnection();
