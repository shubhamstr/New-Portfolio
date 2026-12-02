import { initializeApp, getApps } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

type RuntimeEnv = Partial<
  Record<
    | 'FIREBASE_API_KEY'
    | 'FIREBASE_AUTH_DOMAIN'
    | 'FIREBASE_PROJECT_ID'
    | 'FIREBASE_STORAGE_BUCKET'
    | 'FIREBASE_MESSAGING_SENDER_ID'
    | 'FIREBASE_APP_ID'
    | 'FIREBASE_ADMIN_UID',
    string
  >
>;

const getEnvValue = (
  key: keyof RuntimeEnv,
  buildTimeValue?: string
): string => {
  const runtimeValue =
    typeof window !== 'undefined'
      ? (window as Window & { __ENV__?: RuntimeEnv }).__ENV__?.[key]
      : undefined;

  if (typeof runtimeValue === 'string' && runtimeValue.trim()) {
    return runtimeValue.trim();
  }
  return (buildTimeValue ?? '').trim();
};

const firebaseConfig = {
  apiKey: getEnvValue('FIREBASE_API_KEY', process.env.FIREBASE_API_KEY),
  authDomain: getEnvValue(
    'FIREBASE_AUTH_DOMAIN',
    process.env.FIREBASE_AUTH_DOMAIN
  ),
  projectId: getEnvValue('FIREBASE_PROJECT_ID', process.env.FIREBASE_PROJECT_ID),
  storageBucket: getEnvValue(
    'FIREBASE_STORAGE_BUCKET',
    process.env.FIREBASE_STORAGE_BUCKET
  ),
  messagingSenderId: getEnvValue(
    'FIREBASE_MESSAGING_SENDER_ID',
    process.env.FIREBASE_MESSAGING_SENDER_ID
  ),
  appId: getEnvValue('FIREBASE_APP_ID', process.env.FIREBASE_APP_ID),
};

const isConfigured = Object.values(firebaseConfig).every(
  (value) => value && !String(value).startsWith('REPLACE_WITH_')
);

const rawAdminUid = getEnvValue(
  'FIREBASE_ADMIN_UID',
  process.env.FIREBASE_ADMIN_UID
);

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
