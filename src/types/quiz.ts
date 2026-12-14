export interface McqQuestion {
  id: string;
  chapterId: number;
  number: number;
  question: string;
  source?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface Chapter {
  id: number;
  numberLabel: string;
  title: string;
  bookPages: string;
  description: string;
  questions: McqQuestion[];
}

export type QuizMode =
  | 'chapter'
  | 'mock'
  | 'mistakes'
  | 'bookmarks';

export interface QuizConfig {
  mode: QuizMode;
  title: string;
  chapterIds: number[];
  questionIds: string[];
  negativeMarking: boolean;
  timeLimitSeconds: number | null;
}

export interface AnswerRecord {
  questionId: string;
  chapterId: number;
  selectedIndex: number;
  isCorrect: boolean;
  answeredAt: number;
}

export interface QuizAttempt {
  id: string;
  title: string;
  mode: QuizMode;
  chapterIds: number[];
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  negativeMarking: boolean;
  netScore: number;
  accuracyPercent: number;
  durationSeconds: number;
  completedAt: number;
  answers: AnswerRecord[];
}

export interface QuestionStats {
  attempts: number;
  correct: number;
  wrong: number;
  lastCorrect: boolean;
  lastAnsweredAt: number;
}

export interface StudyProgress {
  questionStats: Record<string, QuestionStats>;
  mistakeIds: string[];
  mistakeStreaks: Record<string, number>;
  bookmarkIds: string[];
  attempts: QuizAttempt[];
  studyActivityByDate: Record<string, number>;
}

export interface DailyDayActivity {
  dateKey: string;
  shortLabel: string;
  count: number;
  isToday: boolean;
}

export interface DailyStreakSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  studiedToday: boolean;
  todayQuestions: number;
  dailyGoalTarget: number;
  goalMetToday: boolean;
  totalActiveDays: number;
  last7Days: DailyDayActivity[];
}

export interface StudyReminderSettings {
  enabled: boolean;
  timeOfDay: string;
  dailyGoal: number;
  lastNotifiedDate: string | null;
  lastDismissedDate: string | null;
}

export interface ReadinessEvaluation {
  readyProbability: number;
  readyConfidence: number;
  studyPriority: string;
  priorityConfidence: number;
  priorityProbabilities: Record<string, number>;
  rubricScore: number;
  rubricNormalized: number;
  rubricConfidence: number;
  rubricLegend: Record<string, string>;
  rubricProbabilities: Record<string, number>;
  evaluatedAt: number;
}
