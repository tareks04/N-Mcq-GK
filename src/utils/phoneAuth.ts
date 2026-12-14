import type { StudyProgress, StudyReminderSettings } from '../types/quiz';
import { INITIAL_PROGRESS } from './quizEngine';
import { DEFAULT_REMINDER_SETTINGS } from './storage';

export type AuthFormMode = 'login' | 'register';

export interface NormalizedPhoneAccount {
  canonicalDigits: string;
  displayPhone: string;
  syntheticEmail: string;
}

export type AuthValidationResult =
  | {
      ok: true;
      normalized: NormalizedPhoneAccount;
      password: string;
      displayName: string;
    }
  | {
      ok: false;
      error: string;
    };

export const PHONE_AUTH_MIN_DIGITS = 7;
export const PHONE_AUTH_MAX_DIGITS = 15;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;
export const DISPLAY_NAME_MAX_LENGTH = 80;
export const PHONE_LABEL_MAX_LENGTH = 32;
export const MAX_MISTAKES_CLOUD = 900;
export const MAX_BOOKMARKS_CLOUD = 900;
export const MAX_QUESTION_STATS_CLOUD = 900;
export const MAX_ATTEMPTS_CLOUD = 40;
export const MAX_ACTIVITY_DAYS_CLOUD = 1095;

export function normalizePhoneNumber(rawInput: string): NormalizedPhoneAccount | null {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return null;
  }

  let digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Normalize standard 11-digit Bangladeshi mobile numbers (013..019...) to +880 format
  // so typing "01712345678" on mobile and "+880 1712-345678" on PC hits the exact same account.
  if (digits.length === 11 && /^01[3-9]\d{8}$/.test(digits)) {
    digits = `88${digits}`;
  } else if (digits.length === 10 && /^1[3-9]\d{8}$/.test(digits)) {
    digits = `880${digits}`;
  }

  if (digits.length < PHONE_AUTH_MIN_DIGITS || digits.length > PHONE_AUTH_MAX_DIGITS) {
    return null;
  }

  const displayPhone = `+${digits}`.slice(0, PHONE_LABEL_MAX_LENGTH);
  return {
    canonicalDigits: digits,
    displayPhone,
    syntheticEmail: `${digits}@phone.medigk.app`,
  };
}

export function validateAuthForm(params: {
  mode: AuthFormMode;
  phone: string;
  password: string;
  confirmPassword?: string;
  displayName?: string;
}): AuthValidationResult {
  const normalized = normalizePhoneNumber(params.phone);
  if (!normalized) {
    return {
      ok: false,
      error: 'Enter a valid phone number (7–15 digits, e.g. 01712345678).',
    };
  }

  if (params.password.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    };
  }

  if (params.password.length > PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      error: `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`,
    };
  }

  if (params.mode === 'register') {
    if (params.confirmPassword !== params.password) {
      return {
        ok: false,
        error: 'Passwords do not match.',
      };
    }
  }

  const cleanName = (params.displayName ?? '').trim().slice(0, DISPLAY_NAME_MAX_LENGTH);
  const displayName = cleanName || normalized.displayPhone;

  return {
    ok: true,
    normalized,
    password: params.password,
    displayName,
  };
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect phone number or password. Double-check both or create a new account.';
    case 'auth/email-already-in-use':
      return 'An account with this phone number already exists. Switch to Sign In and enter your password.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 6 characters).';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is disabled in Firebase. Enable Google under Authentication -> Sign-in method for Google login, or Email/Password for phone-and-password accounts.';
    case 'auth/unauthorized-domain':
      return 'This website domain is not authorized in Firebase. Add tareks04.github.io under Authentication -> Settings -> Authorized domains.';
    case 'auth/invalid-oauth-client-id':
      return 'Firebase Google OAuth client is invalid or out of sync. Re-enable Google in Firebase Authentication and verify the Web OAuth client ID and secret.';
    case 'auth/unauthorized-continue-uri':
      return 'The sign-in return URL is not authorized. Add this website domain under Firebase Authentication -> Settings -> Authorized domains.';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return 'Firebase rejected this app configuration. Verify the Firebase Web API key and that this web app belongs to project plasma-epoch-h6t0w.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using another sign-in method. Sign in with that method first, then link Google from the same account.';
    case 'auth/user-disabled':
      return 'This Firebase account has been disabled. Contact the app administrator.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Wait a few minutes before trying again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing login. Click Continue with Google and finish the Google prompt.';
    case 'auth/popup-blocked':
      return 'The browser blocked the Google sign-in popup. The app will try a full-page redirect instead.';
    case 'auth/cancelled-popup-request':
      return 'A Google sign-in popup was already opening. Wait for it to finish, then try again.';
    case 'auth/web-storage-unsupported':
      return 'This browser is blocking the storage required for Google sign-in. Enable site data/cookies for this website and retry.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase. Check your internet connection, VPN, or content blocker and retry.';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'Sign-in failed. Please try again.';
  }
}

export function sanitizeReminderSettingsForCloud(
  settings: Partial<StudyReminderSettings> | undefined,
): StudyReminderSettings {
  const timeOfDay =
    typeof settings?.timeOfDay === 'string' && /^\d{2}:\d{2}$/.test(settings.timeOfDay)
      ? settings.timeOfDay
      : DEFAULT_REMINDER_SETTINGS.timeOfDay;
  const rawGoal =
    typeof settings?.dailyGoal === 'number' && Number.isFinite(settings.dailyGoal)
      ? Math.floor(settings.dailyGoal)
      : DEFAULT_REMINDER_SETTINGS.dailyGoal;
  const dailyGoal = Math.max(1, Math.min(500, rawGoal));

  const lastNotifiedDate =
    typeof settings?.lastNotifiedDate === 'string' && settings.lastNotifiedDate.length <= 16
      ? settings.lastNotifiedDate
      : null;
  const lastDismissedDate =
    typeof settings?.lastDismissedDate === 'string' && settings.lastDismissedDate.length <= 16
      ? settings.lastDismissedDate
      : null;

  return {
    enabled: Boolean(settings?.enabled),
    timeOfDay,
    dailyGoal,
    lastNotifiedDate,
    lastDismissedDate,
  };
}

export function sanitizeStudyProgressForCloud(
  progress: Partial<StudyProgress> | undefined,
): StudyProgress {
  if (!progress) {
    return INITIAL_PROGRESS;
  }

  const mistakeIds = Array.isArray(progress.mistakeIds)
    ? Array.from(
        new Set(
          progress.mistakeIds.filter(
            (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64,
          ),
        ),
      ).slice(0, MAX_MISTAKES_CLOUD)
    : [];
  const mistakeSet = new Set(mistakeIds);

  const mistakeStreaks: Record<string, number> = {};
  if (progress.mistakeStreaks && typeof progress.mistakeStreaks === 'object') {
    for (const [id, count] of Object.entries(progress.mistakeStreaks)) {
      if (
        mistakeSet.has(id) &&
        typeof count === 'number' &&
        Number.isFinite(count) &&
        Object.keys(mistakeStreaks).length < MAX_MISTAKES_CLOUD
      ) {
        mistakeStreaks[id] = Math.max(0, Math.min(2, Math.floor(count)));
      }
    }
  }

  const bookmarkIds = Array.isArray(progress.bookmarkIds)
    ? Array.from(
        new Set(
          progress.bookmarkIds.filter(
            (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64,
          ),
        ),
      ).slice(0, MAX_BOOKMARKS_CLOUD)
    : [];

  const questionStats: StudyProgress['questionStats'] = {};
  if (progress.questionStats && typeof progress.questionStats === 'object') {
    for (const [id, stat] of Object.entries(progress.questionStats)) {
      if (
        id.length > 0 &&
        id.length <= 64 &&
        stat &&
        typeof stat === 'object' &&
        Object.keys(questionStats).length < MAX_QUESTION_STATS_CLOUD
      ) {
        questionStats[id] = {
          attempts: Math.max(0, Math.floor(Number(stat.attempts) || 0)),
          correct: Math.max(0, Math.floor(Number(stat.correct) || 0)),
          wrong: Math.max(0, Math.floor(Number(stat.wrong) || 0)),
          lastCorrect: Boolean(stat.lastCorrect),
          lastAnsweredAt: Math.max(0, Math.floor(Number(stat.lastAnsweredAt) || 0)),
        };
      }
    }
  }

  const studyActivityByDate: Record<string, number> = {};
  if (progress.studyActivityByDate && typeof progress.studyActivityByDate === 'object') {
    const sortedEntries = Object.entries(progress.studyActivityByDate)
      .filter(
        ([key, val]) =>
          /^\d{4}-\d{2}-\d{2}$/.test(key) &&
          typeof val === 'number' &&
          Number.isFinite(val) &&
          val > 0,
      )
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, MAX_ACTIVITY_DAYS_CLOUD);

    for (const [dateKey, count] of sortedEntries) {
      studyActivityByDate[dateKey] = Math.floor(count);
    }
  }

  const attempts = Array.isArray(progress.attempts)
    ? progress.attempts.slice(-MAX_ATTEMPTS_CLOUD)
    : [];

  return {
    questionStats,
    mistakeIds,
    mistakeStreaks,
    bookmarkIds,
    attempts,
    studyActivityByDate,
  };
}

export function mergeStudyProgress(
  cloud: StudyProgress,
  local: StudyProgress,
): StudyProgress {
  const questionStats: StudyProgress['questionStats'] = { ...cloud.questionStats };
  for (const [qid, localStat] of Object.entries(local.questionStats)) {
    const cloudStat = questionStats[qid];
    if (!cloudStat || localStat.lastAnsweredAt > cloudStat.lastAnsweredAt) {
      questionStats[qid] = localStat;
    }
  }

  const mistakeIds = Array.from(new Set([...cloud.mistakeIds, ...local.mistakeIds])).slice(
    0,
    MAX_MISTAKES_CLOUD,
  );
  const mistakeStreaks: Record<string, number> = {};
  for (const qid of mistakeIds) {
    mistakeStreaks[qid] = Math.max(
      cloud.mistakeStreaks[qid] ?? 0,
      local.mistakeStreaks[qid] ?? 0,
    );
  }

  const bookmarkIds = Array.from(new Set([...cloud.bookmarkIds, ...local.bookmarkIds])).slice(
    0,
    MAX_BOOKMARKS_CLOUD,
  );

  const attemptMap = new Map(cloud.attempts.map((att) => [att.id, att]));
  for (const att of local.attempts) {
    if (!attemptMap.has(att.id)) {
      attemptMap.set(att.id, att);
    }
  }
  const attempts = Array.from(attemptMap.values())
    .sort((a, b) => a.completedAt - b.completedAt)
    .slice(-MAX_ATTEMPTS_CLOUD);

  const studyActivityByDate: Record<string, number> = { ...cloud.studyActivityByDate };
  for (const [dateKey, count] of Object.entries(local.studyActivityByDate)) {
    studyActivityByDate[dateKey] = Math.max(studyActivityByDate[dateKey] ?? 0, count);
  }

  return sanitizeStudyProgressForCloud({
    questionStats,
    mistakeIds,
    mistakeStreaks,
    bookmarkIds,
    attempts,
    studyActivityByDate,
  });
}
