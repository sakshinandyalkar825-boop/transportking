import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import {
  getFirestore,
  initializeFirestore,
  setLogLevel,
  type Firestore,
} from 'firebase/firestore';

/**
 * Firebase configuration module for TransBharat Logistics (Maharaja Transport).
 * Reads keys from Vite environment variables (`.env.local`).
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

export const isFirebaseConfigured = (): boolean => {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
};

let cachedApp: FirebaseApp | null = null;
let cachedAnalytics: Analytics | null = null;
let cachedDb: Firestore | null = null;

/**
 * Returns the initialized FirebaseApp singleton if configured, or null otherwise.
 */
export const getFirebaseApp = (): FirebaseApp | null => {
  if (!isFirebaseConfigured()) return null;
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return cachedApp;
};

export const firebaseApp = getFirebaseApp();

/**
 * Returns the initialized Firestore singleton if Firebase is configured, or null otherwise.
 */
export const getFirestoreDb = (): Firestore | null => {
  if (cachedDb) return cachedDb;
  const app = getFirebaseApp();
  if (!app) return null;
  setLogLevel('error');
  try {
    // Auto-detect long-polling avoids repeated QUIC / WebChannelListen drops on restricted or flaky networks
    cachedDb = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    // Fallback if Firestore was already initialized during HMR
    cachedDb = getFirestore(app);
  }
  return cachedDb;
};

/**
 * Safely initializes Firebase Analytics in supported browser environments.
 */
export const initFirebaseAnalytics = async (): Promise<Analytics | null> => {
  if (cachedAnalytics) return cachedAnalytics;
  const app = getFirebaseApp();
  if (!app || !firebaseConfig.measurementId || typeof window === 'undefined') {
    return null;
  }
  try {
    if (await isSupported()) {
      cachedAnalytics = getAnalytics(app);
      return cachedAnalytics;
    }
  } catch {
    // Ignore analytics errors when blocked by browser privacy extensions
  }
  return null;
};
