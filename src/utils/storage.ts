import type { StudyProgress, StudyReminderSettings } from '../types/quiz';
import { INITIAL_PROGRESS } from './quizEngine';

const PROGRESS_STORAGE_KEY = 'medi_gk_progress_v1';
const THEME_STORAGE_KEY = 'medi_gk_theme_v1';
const REMINDER_STORAGE_KEY = 'medi_gk_reminder_v1';

function scopedKey(base: string, uid?: string | null): string {
  return uid ? `${base}_${uid}` : base;
}

export type ThemeMode = 'light' | 'dark';

export const DEFAULT_REMINDER_SETTINGS: StudyReminderSettings = {
  enabled: false,
  timeOfDay: '20:00',
  dailyGoal: 20,
  lastNotifiedDate: null,
  lastDismissedDate: null,
};

export function loadProgress(uid?: string | null): StudyProgress {
  if (typeof window === 'undefined') {
    return INITIAL_PROGRESS;
  }
  try {
    const raw = window.localStorage.getItem(scopedKey(PROGRESS_STORAGE_KEY, uid));
    if (!raw) {
      return INITIAL_PROGRESS;
    }
    const parsed = JSON.parse(raw) as Partial<StudyProgress>;
    const mistakeIds = Array.isArray(parsed.mistakeIds) ? parsed.mistakeIds : [];
    const mistakeSet = new Set(mistakeIds);
    const rawStreaks =
      parsed.mistakeStreaks && typeof parsed.mistakeStreaks === 'object'
        ? parsed.mistakeStreaks
        : {};
    const mistakeStreaks: Record<string, number> = {};
    for (const [id, value] of Object.entries(rawStreaks)) {
      if (mistakeSet.has(id) && typeof value === 'number' && Number.isFinite(value)) {
        mistakeStreaks[id] = Math.max(0, Math.min(2, Math.floor(value)));
      }
    }
    const rawActivity =
      parsed.studyActivityByDate && typeof parsed.studyActivityByDate === 'object'
        ? parsed.studyActivityByDate
        : {};
    const studyActivityByDate: Record<string, number> = {};
    for (const [dateKey, count] of Object.entries(rawActivity)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && typeof count === 'number' && Number.isFinite(count) && count > 0) {
        studyActivityByDate[dateKey] = Math.floor(count);
      }
    }
    return {
      questionStats:
        parsed.questionStats && typeof parsed.questionStats === 'object'
          ? parsed.questionStats
          : {},
      mistakeIds,
      mistakeStreaks,
      bookmarkIds: Array.isArray(parsed.bookmarkIds) ? parsed.bookmarkIds : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      studyActivityByDate,
    };
  } catch {
    return INITIAL_PROGRESS;
  }
}

export function saveProgress(progress: StudyProgress, uid?: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(scopedKey(PROGRESS_STORAGE_KEY, uid), JSON.stringify(progress));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function clearProgress(uid?: string | null): StudyProgress {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(scopedKey(PROGRESS_STORAGE_KEY, uid));
    } catch {
      // Ignore storage errors
    }
  }
  return INITIAL_PROGRESS;
}

export function clearLegacyGuestProgress(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadReminderSettings(uid?: string | null): StudyReminderSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_REMINDER_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(scopedKey(REMINDER_STORAGE_KEY, uid));
    if (!raw) {
      return DEFAULT_REMINDER_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<StudyReminderSettings>;
    const timeOfDay =
      typeof parsed.timeOfDay === 'string' && /^\d{2}:\d{2}$/.test(parsed.timeOfDay)
        ? parsed.timeOfDay
        : DEFAULT_REMINDER_SETTINGS.timeOfDay;
    const dailyGoal =
      typeof parsed.dailyGoal === 'number' && Number.isFinite(parsed.dailyGoal) && parsed.dailyGoal > 0
        ? Math.floor(parsed.dailyGoal)
        : DEFAULT_REMINDER_SETTINGS.dailyGoal;
    return {
      enabled: Boolean(parsed.enabled),
      timeOfDay,
      dailyGoal,
      lastNotifiedDate:
        typeof parsed.lastNotifiedDate === 'string' ? parsed.lastNotifiedDate : null,
      lastDismissedDate:
        typeof parsed.lastDismissedDate === 'string' ? parsed.lastDismissedDate : null,
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export function saveReminderSettings(
  settings: StudyReminderSettings,
  uid?: string | null,
): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(scopedKey(REMINDER_STORAGE_KEY, uid), JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'light';
  }
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#131C2E' : '#FFFFFF');
    }
  } catch {
    // Ignore storage errors
  }
}
