import type { DailyStreakSummary } from '../types/quiz';

export type BrowserNotificationPermissionState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

export function getBrowserNotificationPermission(): BrowserNotificationPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermissionState> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission ?? 'unsupported';
  }
}

export function buildStudyReminderCopy(streak: DailyStreakSummary): {
  title: string;
  body: string;
} {
  const remaining = Math.max(0, streak.dailyGoalTarget - streak.todayQuestions);
  const title =
    streak.currentStreakDays > 0
      ? `Medi GK Prep — Keep your ${streak.currentStreakDays}-day streak alive`
      : 'Medi GK Prep — Daily Study Reminder';

  const body =
    remaining > 0
      ? `Answer ${remaining} more ${remaining === 1 ? 'MCQ' : 'MCQs'} today to hit your ${streak.dailyGoalTarget}-question daily goal.`
      : 'Time for a quick GK chapter quiz to keep your preparation sharp.';

  return { title, body };
}

export function dispatchBrowserStudyNotification(streak: DailyStreakSummary): boolean {
  if (
    typeof window === 'undefined' ||
    typeof Notification === 'undefined' ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }
  try {
    const { title, body } = buildStudyReminderCopy(streak);
    const notification = new Notification(title, {
      body,
      icon: '/app-logo.png',
      tag: 'medi-gk-daily-reminder',
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
