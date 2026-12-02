import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
} from 'firebase/firestore';
import { firebaseReady, firestore } from './firebase';

export const CONTACT_MESSAGES_COLLECTION = 'contactMessages';

export type ContactMessageItem = {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  message: string;
  source: string;
  createdAtMs: number | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseCreatedAtMs = (value: unknown): number | null => {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.getTime();
  }
  if (isRecord(value)) {
    if (typeof value.toMillis === 'function') {
      const millis = (value.toMillis as () => unknown)();
      return typeof millis === 'number' && Number.isFinite(millis)
        ? millis
        : null;
    }
    if (typeof value.seconds === 'number' && Number.isFinite(value.seconds)) {
      return value.seconds * 1000;
    }
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
};

export const normalizeContactMessage = (
  id: string,
  raw: unknown
): ContactMessageItem => {
  const data = isRecord(raw) ? raw : {};

  return {
    id,
    fullName: typeof data.fullName === 'string' ? data.fullName : '',
    email: typeof data.email === 'string' ? data.email : '',
    subject:
      typeof data.subject === 'string' && data.subject.trim()
        ? data.subject
        : 'Portfolio contact',
    message: typeof data.message === 'string' ? data.message : '',
    source: typeof data.source === 'string' ? data.source : '',
    createdAtMs: parseCreatedAtMs(data.createdAt),
  };
};

export const fetchContactMessagesFromFirestore = async (): Promise<
  ContactMessageItem[]
> => {
  if (!firebaseReady || !firestore) {
    throw new Error(
      'Firebase is not configured. Check your environment variables.'
    );
  }

  const messagesQuery = query(
    collection(firestore, CONTACT_MESSAGES_COLLECTION),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(messagesQuery);

  return snapshot.docs.map((docSnap) =>
    normalizeContactMessage(docSnap.id, docSnap.data())
  );
};

export const deleteContactMessageFromFirestore = async (
  id: string
): Promise<void> => {
  if (!firebaseReady || !firestore) {
    throw new Error(
      'Firebase is not configured. Check your environment variables.'
    );
  }

  await deleteDoc(doc(firestore, CONTACT_MESSAGES_COLLECTION, id));
};
