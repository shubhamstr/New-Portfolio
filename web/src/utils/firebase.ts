import { initializeApp, getApps } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY ?? '',
  authDomain: process.env.FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.FIREBASE_APP_ID ?? '',
};

const isConfigured = Object.values(firebaseConfig).every(
  (value) => value && !String(value).startsWith('REPLACE_WITH_')
);

const rawAdminUid = (process.env.FIREBASE_ADMIN_UID ?? '').trim();

export const firebaseAdminUid =
  rawAdminUid && !rawAdminUid.startsWith('REPLACE_WITH_') ? rawAdminUid : '';

export const firebaseReady = isConfigured;

export const firebaseApp = isConfigured
  ? getApps().length
    ? getApps()[0]
    : initializeApp(firebaseConfig)
  : null;

export const firestore = firebaseApp ? getFirestore(firebaseApp) : null;

export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;

export const googleProvider = new GoogleAuthProvider();

export const isAuthorizedAdmin = (uid?: string | null): boolean => {
  if (!uid) return false;
  if (!firebaseAdminUid) return true;
  return uid === firebaseAdminUid;
};
