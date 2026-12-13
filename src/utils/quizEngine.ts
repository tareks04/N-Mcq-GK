import type {
  AnswerRecord,
  Chapter,
  McqQuestion,
  QuizAttempt,
  QuizConfig,
  StudyProgress,
} from '../types/quiz';

export const OPTION_LABELS_BN = ['ক', 'খ', 'গ', 'ঘ'] as const;

export const INITIAL_PROGRESS: StudyProgress = {
  questionStats: {},
  mistakeIds: [],
  bookmarkIds: [],
  attempts: [],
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
      mistakeSet.delete(answer.questionId);
    } else {
      mistakeSet.add(answer.questionId);
    }
  }

  return {
    questionStats: nextStats,
    mistakeIds: Array.from(mistakeSet),
    bookmarkIds: [...prev.bookmarkIds],
    attempts: [attempt, ...prev.attempts].slice(0, 60),
  };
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
  return {
    ...prev,
    mistakeIds: prev.mistakeIds.filter((id) => id !== questionId),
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
        if (stat.lastCorrect) {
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
