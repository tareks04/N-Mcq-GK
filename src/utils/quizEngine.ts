import type {
  AnswerRecord,
  Chapter,
  DailyDayActivity,
  DailyStreakSummary,
  McqQuestion,
  QuizAttempt,
  QuizConfig,
  StudyProgress,
  StudyReminderSettings,
} from '../types/quiz';

export const OPTION_LABELS_BN = ['ক', 'খ', 'গ', 'ঘ'] as const;
export const MISTAKE_CLEAR_STREAK_REQUIRED = 3;

export const INITIAL_PROGRESS: StudyProgress = {
  questionStats: {},
  mistakeIds: [],
  mistakeStreaks: {},
  bookmarkIds: [],
  attempts: [],
  studyActivityByDate: {},
};

function createRng(seed?: number): () => number {
  if (seed === undefined) {
    return () => Math.random();
  }
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffleItems<T>(items: readonly T[], seed?: number): T[] {
  const copy = [...items];
  const rand = createRng(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateMockExamQuestions(
  chapters: readonly Chapter[],
  selectedChapterIds: readonly number[],
  requestedCount: number,
  seed?: number,
): McqQuestion[] {
  const targetCount = Math.max(1, Math.floor(requestedCount));
  const chapterSet = new Set(selectedChapterIds);
  const activeChapters =
    chapterSet.size > 0
      ? chapters.filter((ch) => chapterSet.has(ch.id))
      : [...chapters];

  if (activeChapters.length === 0) {
    return [];
  }

  const rand = createRng(seed);
  const buckets = shuffleItems(
    activeChapters.map((ch) => shuffleItems(ch.questions, Math.floor(rand() * 1_000_000))),
    seed !== undefined ? seed + 17 : undefined,
  );

  const selected: McqQuestion[] = [];
  let round = 0;
  while (selected.length < targetCount) {
    let addedInRound = false;
    for (const bucket of buckets) {
      if (round < bucket.length) {
        selected.push(bucket[round]);
        addedInRound = true;
        if (selected.length >= targetCount) {
          break;
        }
      }
    }
    if (!addedInRound) {
      break;
    }
    round += 1;
  }

  return selected;
}

export function scoreQuizSession(params: {
  attemptId: string;
  config: QuizConfig;
  questions: readonly McqQuestion[];
  answersByQuestionId: Record<string, AnswerRecord>;
  durationSeconds: number;
  completedAt?: number;
}): QuizAttempt {
  const {
    attemptId,
    config,
    questions,
    answersByQuestionId,
    durationSeconds,
    completedAt = Date.now(),
  } = params;

  const orderedAnswers: AnswerRecord[] = [];
  let correctCount = 0;
  let wrongCount = 0;

  for (const question of questions) {
    const ans = answersByQuestionId[question.id];
    if (ans) {
      orderedAnswers.push(ans);
      if (ans.isCorrect) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    }
  }

  const totalQuestions = questions.length;
  const answeredCount = orderedAnswers.length;
  const skippedCount = Math.max(0, totalQuestions - answeredCount);
  const penalty = config.negativeMarking ? wrongCount * 0.25 : 0;
  const netScore = Math.round((correctCount - penalty) * 100) / 100;
  const accuracyPercent =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 1000) / 10 : 0;

  return {
    id: attemptId,
    title: config.title,
    mode: config.mode,
    chapterIds: [...config.chapterIds],
    totalQuestions,
    correctCount,
    wrongCount,
    skippedCount,
    negativeMarking: config.negativeMarking,
    netScore,
    accuracyPercent,
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
    completedAt,
    answers: orderedAnswers,
  };
}

export function applyAttemptToProgress(
  prev: StudyProgress,
  attempt: QuizAttempt,
): StudyProgress {
  const nextStats = { ...prev.questionStats };
  const mistakeSet = new Set(prev.mistakeIds);
  const nextStreaks: Record<string, number> = { ...(prev.mistakeStreaks ?? {}) };

  for (const answer of attempt.answers) {
    const existing = nextStats[answer.questionId];
    nextStats[answer.questionId] = {
      attempts: (existing?.attempts ?? 0) + 1,
      correct: (existing?.correct ?? 0) + (answer.isCorrect ? 1 : 0),
      wrong: (existing?.wrong ?? 0) + (answer.isCorrect ? 0 : 1),
      lastCorrect: answer.isCorrect,
      lastAnsweredAt: answer.answeredAt,
    };

    if (answer.isCorrect) {
      if (mistakeSet.has(answer.questionId)) {
        const nextStreak = (nextStreaks[answer.questionId] ?? 0) + 1;
        if (nextStreak >= MISTAKE_CLEAR_STREAK_REQUIRED) {
          mistakeSet.delete(answer.questionId);
          delete nextStreaks[answer.questionId];
        } else {
          nextStreaks[answer.questionId] = nextStreak;
        }
      } else {
        delete nextStreaks[answer.questionId];
      }
    } else {
      mistakeSet.add(answer.questionId);
      nextStreaks[answer.questionId] = 0;
    }
  }

  for (const qId of Object.keys(nextStreaks)) {
    if (!mistakeSet.has(qId)) {
      delete nextStreaks[qId];
    }
  }

  const nextActivity: Record<string, number> = { ...(prev.studyActivityByDate ?? {}) };
  const attemptDateKey = toLocalDateKey(attempt.completedAt);
  const answeredInAttempt = attempt.answers.length;
  if (answeredInAttempt > 0) {
    nextActivity[attemptDateKey] = (nextActivity[attemptDateKey] ?? 0) + answeredInAttempt;
  }

  return {
    questionStats: nextStats,
    mistakeIds: Array.from(mistakeSet),
    mistakeStreaks: nextStreaks,
    bookmarkIds: [...prev.bookmarkIds],
    attempts: [attempt, ...prev.attempts].slice(0, 60),
    studyActivityByDate: nextActivity,
  };
}

export function getMistakeStreak(progress: StudyProgress, questionId: string): number {
  if (!progress.mistakeIds.includes(questionId)) {
    return 0;
  }
  const raw = progress.mistakeStreaks?.[questionId] ?? 0;
  return Math.max(0, Math.min(MISTAKE_CLEAR_STREAK_REQUIRED - 1, Math.floor(raw)));
}

export function toggleBookmarkInProgress(
  prev: StudyProgress,
  questionId: string,
): StudyProgress {
  const exists = prev.bookmarkIds.includes(questionId);
  const bookmarkIds = exists
    ? prev.bookmarkIds.filter((id) => id !== questionId)
    : [questionId, ...prev.bookmarkIds];
  return {
    ...prev,
    bookmarkIds,
  };
}

export function removeMistakeInProgress(
  prev: StudyProgress,
  questionId: string,
): StudyProgress {
  if (!prev.mistakeIds.includes(questionId)) {
    return prev;
  }
  const nextStreaks = { ...(prev.mistakeStreaks ?? {}) };
  delete nextStreaks[questionId];
  return {
    ...prev,
    mistakeIds: prev.mistakeIds.filter((id) => id !== questionId),
    mistakeStreaks: nextStreaks,
  };
}

export interface ChapterMasterySummary {
  chapterId: number;
  numberLabel: string;
  title: string;
  bookPages: string;
  totalQuestions: number;
  attemptedQuestions: number;
  masteredQuestions: number;
  totalAttempts: number;
  totalCorrect: number;
  accuracyPercent: number;
  coveragePercent: number;
  mistakeCount: number;
}

export function computeChapterMastery(
  chapters: readonly Chapter[],
  progress: StudyProgress,
): ChapterMasterySummary[] {
  const mistakeSet = new Set(progress.mistakeIds);

  return chapters.map((chapter) => {
    let attemptedQuestions = 0;
    let masteredQuestions = 0;
    let totalAttempts = 0;
    let totalCorrect = 0;
    let mistakeCount = 0;

    for (const q of chapter.questions) {
      if (mistakeSet.has(q.id)) {
        mistakeCount += 1;
      }
      const stat = progress.questionStats[q.id];
      if (stat && stat.attempts > 0) {
        attemptedQuestions += 1;
        totalAttempts += stat.attempts;
        totalCorrect += stat.correct;
        if (!mistakeSet.has(q.id) && stat.lastCorrect) {
          masteredQuestions += 1;
        }
      }
    }

    const totalQuestions = chapter.questions.length;
    const accuracyPercent =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 1000) / 10 : 0;
    const coveragePercent =
      totalQuestions > 0
        ? Math.round((attemptedQuestions / totalQuestions) * 1000) / 10
        : 0;

    return {
      chapterId: chapter.id,
      numberLabel: chapter.numberLabel,
      title: chapter.title,
      bookPages: chapter.bookPages,
      totalQuestions,
      attemptedQuestions,
      masteredQuestions,
      totalAttempts,
      totalCorrect,
      accuracyPercent,
      coveragePercent,
      mistakeCount,
    };
  });
}

export interface OverallStudyMetrics {
  totalBankQuestions: number;
  uniqueAnswered: number;
  masteredCount: number;
  chaptersMastered: number;
  chaptersAttempted: number;
  overallAccuracyPercent: number;
  totalAttempts: number;
  unresolvedMistakesCount: number;
  bookmarkCount: number;
}

export function computeOverallMetrics(
  chapters: readonly Chapter[],
  progress: StudyProgress,
): OverallStudyMetrics {
  const chapterSummaries = computeChapterMastery(chapters, progress);

  let totalBankQuestions = 0;
  let uniqueAnswered = 0;
  let masteredCount = 0;
  let totalQuestionAttempts = 0;
  let totalCorrectAnswers = 0;
  let chaptersMastered = 0;
  let chaptersAttempted = 0;

  for (const ch of chapterSummaries) {
    totalBankQuestions += ch.totalQuestions;
    uniqueAnswered += ch.attemptedQuestions;
    masteredCount += ch.masteredQuestions;
    totalQuestionAttempts += ch.totalAttempts;
    totalCorrectAnswers += ch.totalCorrect;

    if (ch.attemptedQuestions > 0) {
      chaptersAttempted += 1;
    }
    if (
      ch.totalQuestions > 0 &&
      ch.attemptedQuestions >= Math.ceil(ch.totalQuestions * 0.7) &&
      ch.accuracyPercent >= 75
    ) {
      chaptersMastered += 1;
    }
  }

  const overallAccuracyPercent =
    totalQuestionAttempts > 0
      ? Math.round((totalCorrectAnswers / totalQuestionAttempts) * 1000) / 10
      : 0;

  return {
    totalBankQuestions,
    uniqueAnswered,
    masteredCount,
    chaptersMastered,
    chaptersAttempted,
    overallAccuracyPercent,
    totalAttempts: progress.attempts.length,
    unresolvedMistakesCount: progress.mistakeIds.length,
    bookmarkCount: progress.bookmarkIds.length,
  };
}

export function filterQuestions(
  questions: readonly McqQuestion[],
  query: string,
  chapterId?: number | 'all',
): McqQuestion[] {
  const normalizedQuery = query.trim().toLowerCase();

  return questions.filter((q) => {
    if (chapterId !== undefined && chapterId !== 'all' && q.chapterId !== chapterId) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    if (q.question.toLowerCase().includes(normalizedQuery)) {
      return true;
    }
    if (q.explanation.toLowerCase().includes(normalizedQuery)) {
      return true;
    }
    if (q.source && q.source.toLowerCase().includes(normalizedQuery)) {
      return true;
    }
    return q.options.some((opt) => opt.toLowerCase().includes(normalizedQuery));
  });
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function formatShortDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toISOString().slice(0, 16).replace('T', ' ');
  }
}

const WEEKDAY_SHORT_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function toLocalDateKey(timestampMs: number): string {
  const date = new Date(timestampMs);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftLocalDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const shifted = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return toLocalDateKey(shifted.getTime());
}

function buildMergedDailyActivityMap(progress: StudyProgress): Record<string, number> {
  const fromAttempts: Record<string, number> = {};
  for (const att of progress.attempts) {
    const answered = att.answers.length > 0 ? att.answers.length : att.correctCount + att.wrongCount;
    if (answered > 0) {
      const key = toLocalDateKey(att.completedAt);
      fromAttempts[key] = (fromAttempts[key] ?? 0) + answered;
    }
  }

  const merged: Record<string, number> = { ...fromAttempts };
  for (const [key, count] of Object.entries(progress.studyActivityByDate ?? {})) {
    if (typeof count === 'number' && count > 0) {
      merged[key] = Math.max(merged[key] ?? 0, Math.floor(count));
    }
  }
  return merged;
}

export function computeDailyStreakSummary(
  progress: StudyProgress,
  dailyGoalTarget = 20,
  nowMs = Date.now(),
): DailyStreakSummary {
  const safeGoal = Math.max(1, Math.floor(dailyGoalTarget));
  const activity = buildMergedDailyActivityMap(progress);
  const todayKey = toLocalDateKey(nowMs);
  const yesterdayKey = shiftLocalDateKey(todayKey, -1);

  const todayQuestions = activity[todayKey] ?? 0;
  const studiedToday = todayQuestions > 0;
  const goalMetToday = todayQuestions >= safeGoal;

  let currentStreakDays = 0;
  let cursor = studiedToday ? todayKey : (activity[yesterdayKey] ?? 0) > 0 ? yesterdayKey : null;
  while (cursor && (activity[cursor] ?? 0) > 0) {
    currentStreakDays += 1;
    cursor = shiftLocalDateKey(cursor, -1);
  }

  const activeDateKeys = Object.keys(activity)
    .filter((k) => activity[k] > 0)
    .sort();

  let longestStreakDays = 0;
  let run = 0;
  let prevKey: string | null = null;
  for (const key of activeDateKeys) {
    if (prevKey && shiftLocalDateKey(prevKey, 1) === key) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreakDays) {
      longestStreakDays = run;
    }
    prevKey = key;
  }
  longestStreakDays = Math.max(longestStreakDays, currentStreakDays);

  const last7Days: DailyDayActivity[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dateKey = shiftLocalDateKey(todayKey, offset);
    const [y, m, d] = dateKey.split('-').map(Number);
    const dayIndex = new Date(y, (m || 1) - 1, d || 1).getDay();
    last7Days.push({
      dateKey,
      shortLabel: offset === 0 ? 'Today' : WEEKDAY_SHORT_LABELS[dayIndex],
      count: activity[dateKey] ?? 0,
      isToday: offset === 0,
    });
  }

  return {
    currentStreakDays,
    longestStreakDays,
    studiedToday,
    todayQuestions,
    dailyGoalTarget: safeGoal,
    goalMetToday,
    totalActiveDays: activeDateKeys.length,
    last7Days,
  };
}

export function isReminderTimeReached(timeOfDay: string, nowMs = Date.now()): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(timeOfDay.trim());
  if (!match) {
    return false;
  }
  const targetHour = Number(match[1]);
  const targetMin = Number(match[2]);
  if (targetHour < 0 || targetHour > 23 || targetMin < 0 || targetMin > 59) {
    return false;
  }
  const now = new Date(nowMs);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = targetHour * 60 + targetMin;
  return currentMinutes >= targetMinutes;
}

export function isInAppReminderDue(
  settings: StudyReminderSettings,
  streak: DailyStreakSummary,
  nowMs = Date.now(),
): boolean {
  if (!settings.enabled || streak.goalMetToday) {
    return false;
  }
  const todayKey = toLocalDateKey(nowMs);
  if (settings.lastDismissedDate === todayKey) {
    return false;
  }
  return isReminderTimeReached(settings.timeOfDay, nowMs);
}

export function shouldTriggerStudyReminder(
  settings: StudyReminderSettings,
  streak: DailyStreakSummary,
  nowMs = Date.now(),
): boolean {
  if (!settings.enabled || streak.goalMetToday) {
    return false;
  }
  const todayKey = toLocalDateKey(nowMs);
  if (settings.lastNotifiedDate === todayKey) {
    return false;
  }
  return isReminderTimeReached(settings.timeOfDay, nowMs);
}
