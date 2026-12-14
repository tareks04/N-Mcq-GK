import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { StudyProgress, StudyReminderSettings } from '../types/quiz';
import {
  sanitizeReminderSettingsForCloud,
  sanitizeStudyProgressForCloud,
} from './phoneAuth';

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
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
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
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface CloudUserProfile {
  ownerId: string;
  phoneLabel: string;
  displayName: string;
}

export function extractPhoneLabelFromUser(user: User): string {
  const email = user.email ?? '';
  if (email.endsWith('@phone.medigk.app')) {
    const digits = email.replace('@phone.medigk.app', '');
    if (digits) {
      return `+${digits}`.slice(0, 32);
    }
  }
  if (user.phoneNumber) {
    return user.phoneNumber.slice(0, 32);
  }
  if (user.email) {
    return user.email.slice(0, 32);
  }
  return 'Student Account';
}

export async function ensureUserProfile(
  user: User,
  overrides?: { phoneLabel?: string; displayName?: string },
): Promise<CloudUserProfile> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const defaultPhone = extractPhoneLabelFromUser(user);
  const phoneLabel = (overrides?.phoneLabel ?? defaultPhone).trim().slice(0, 32) || 'Student Account';
  const displayName =
    (overrides?.displayName ?? user.displayName ?? phoneLabel).trim().slice(0, 80) ||
    'Student';

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(userRef, {
        ownerId: user.uid,
        phoneLabel,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return { ownerId: user.uid, phoneLabel, displayName };
  }

  const data = existingSnap.data();
  const resolvedPhone =
    typeof data.phoneLabel === 'string' && data.phoneLabel.length > 0
      ? data.phoneLabel
      : phoneLabel;
  const resolvedName =
    overrides?.displayName ||
    (typeof data.displayName === 'string' && data.displayName.length > 0
      ? data.displayName
      : displayName);

  if (overrides?.phoneLabel || overrides?.displayName) {
    try {
      await setDoc(
        userRef,
        {
          ownerId: user.uid,
          phoneLabel: resolvedPhone.slice(0, 32),
          displayName: resolvedName.slice(0, 80),
          createdAt: data.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  return {
    ownerId: user.uid,
    phoneLabel: resolvedPhone,
    displayName: resolvedName,
  };
}

export interface CloudSyncPayload {
  progress: StudyProgress;
  reminderSettings: StudyReminderSettings;
}

export async function fetchUserStudySync(uid: string): Promise<CloudSyncPayload | null> {
  const path = `users/${uid}/progress/current`;
  const ref = doc(db, 'users', uid, 'progress', 'current');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return null;
    }
    const raw = snap.data() as Partial<StudyProgress & { reminderSettings?: StudyReminderSettings }>;
    return {
      progress: sanitizeStudyProgressForCloud(raw),
      reminderSettings: sanitizeReminderSettingsForCloud(raw.reminderSettings),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserStudySync(
  uid: string,
  progress: StudyProgress,
  reminderSettings: StudyReminderSettings,
): Promise<void> {
  const path = `users/${uid}/progress/current`;
  const ref = doc(db, 'users', uid, 'progress', 'current');
  const cleanProgress = sanitizeStudyProgressForCloud(progress);
  const cleanReminder = sanitizeReminderSettingsForCloud(reminderSettings);

  try {
    await setDoc(ref, {
      ownerId: uid,
      questionStats: cleanProgress.questionStats,
      mistakeIds: cleanProgress.mistakeIds,
      mistakeStreaks: cleanProgress.mistakeStreaks,
      bookmarkIds: cleanProgress.bookmarkIds,
      attempts: cleanProgress.attempts,
      studyActivityByDate: cleanProgress.studyActivityByDate,
      reminderSettings: cleanReminder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserStudySync(
  uid: string,
  onSync: (payload: CloudSyncPayload | null) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const path = `users/${uid}/progress/current`;
  const ref = doc(db, 'users', uid, 'progress', 'current');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onSync(null);
        return;
      }
      const raw = snap.data() as Partial<
        StudyProgress & { reminderSettings?: StudyReminderSettings }
      >;
      onSync({
        progress: sanitizeStudyProgressForCloud(raw),
        reminderSettings: sanitizeReminderSettingsForCloud(raw.reminderSettings),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}
