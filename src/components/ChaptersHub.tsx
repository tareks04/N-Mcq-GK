import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BookOpen,
  CheckCircle2,
  Flame,
  Moon,
  Play,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type {
  Chapter,
  DailyStreakSummary,
  StudyReminderSettings,
} from '../types/quiz';
import type {
  ChapterMasterySummary,
  OverallStudyMetrics,
} from '../utils/quizEngine';
import type { ThemeMode } from '../utils/storage';
import {
  buildStudyReminderCopy,
  type BrowserNotificationPermissionState,
} from '../utils/studyReminder';

interface ChaptersHubProps {
  chapters: readonly Chapter[];
  chapterMastery: readonly ChapterMasterySummary[];
  metrics: OverallStudyMetrics;
  dailyStreak: DailyStreakSummary;
  reminderSettings: StudyReminderSettings;
  notificationPermission: BrowserNotificationPermissionState;
  showReminderBanner: boolean;
  onToggleReminder: () => void;
  onChangeReminderTime: (timeOfDay: string) => void;
  onChangeDailyGoal: (dailyGoal: number) => void;
  onTestReminder: () => void;
  onDismissReminderBanner: () => void;
  onQuickStartPractice: () => void;
  negativeMarking: boolean;
  onToggleNegativeMarking: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartChapterQuiz: (chapter: Chapter) => void;
  onBrowseChapter: (chapterId: number) => void;
  onOpenMistakes: () => void;
  onOpenGlobalSearch: (query: string) => void;
}

const DAILY_GOAL_OPTIONS = [10, 20, 30, 50] as const;

export function ChaptersHub({
  chapters,
  chapterMastery,
  metrics,
  dailyStreak,
  reminderSettings,
  notificationPermission,
  showReminderBanner,
  onToggleReminder,
  onChangeReminderTime,
  onChangeDailyGoal,
  onTestReminder,
  onDismissReminderBanner,
  onQuickStartPractice,
  negativeMarking,
  onToggleNegativeMarking,
  theme,
  onToggleTheme,
  onStartChapterQuiz,
  onBrowseChapter,
  onOpenMistakes,
  onOpenGlobalSearch,
}: ChaptersHubProps) {
  const [chapterFilter, setChapterFilter] = useState('');

  const masteryByChapterId = useMemo(
    () => new Map(chapterMastery.map((item) => [item.chapterId, item])),
    [chapterMastery],
  );

  const visibleChapters = useMemo(() => {
    const q = chapterFilter.trim().toLowerCase();
    if (!q) {
      return chapters;
    }
    return chapters.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        ch.description.toLowerCase().includes(q) ||
        ch.numberLabel.includes(q) ||
        String(ch.id) === q,
    );
  }, [chapters, chapterFilter]);

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (chapterFilter.trim()) {
      onOpenGlobalSearch(chapterFilter.trim());
    }
  };

  return (
    <div className="space-y-3.5 md:space-y-6">
      <div className="flex flex-col gap-2.5 md:gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#0D9488] uppercase sm:text-xs dark:text-[#14B8A6]">
            MEDI GK UPDATE · ১৮টি অধ্যায় · {metrics.totalBankQuestions} MCQs
          </p>
          <h1 className="mt-0.5 font-display text-xl font-bold tracking-tight text-[#0F172A] md:mt-1 md:text-3xl dark:text-[#F1F5F9]">
            Chapter-Wise GK Exam Prep
          </h1>
          <p className="mt-1.5 hidden max-w-2xl text-sm leading-relaxed text-[#475569] md:block dark:text-[#CBD5E1]">
            Complete chapter-wise question bank with instant Bengali explanations for every incorrect answer and optional -0.25 medical admission negative marking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:gap-2.5 lg:shrink-0 lg:flex-nowrap">
          <button
            type="button"
            onClick={onToggleNegativeMarking}
            aria-pressed={negativeMarking}
            className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] md:min-h-[44px] md:px-3.5 md:py-2 md:text-sm ${
              negativeMarking
                ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E] dark:border-[#14B8A6] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#475569] dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#CBD5E1]'
            }`}
          >
            Negative Marking (-0.25): {negativeMarking ? 'On' : 'Off'}
          </button>

          {metrics.unresolvedMistakesCount > 0 && (
            <button
              type="button"
              onClick={onOpenMistakes}
              className="inline-flex min-h-[40px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#B45309] transition-colors hover:bg-[#FEF3C7] md:min-h-[44px] md:px-3.5 md:py-2 md:text-sm dark:border-[#78350F] dark:bg-[#451A03]/40 dark:text-[#FBBF24] dark:hover:bg-[#451A03]/70"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Review {metrics.unresolvedMistakesCount}{' '}
                {metrics.unresolvedMistakesCount === 1 ? 'Mistake' : 'Mistakes'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-2.5 text-[#475569] transition-colors hover:border-[#0D9488] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] md:min-h-[44px] md:min-w-[44px] md:px-3 dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#CBD5E1] dark:hover:border-[#14B8A6] dark:hover:text-[#F1F5F9]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* 4-column KPI strip */}
      <section
        aria-label="Study overview metrics"
        className="grid grid-cols-2 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] sm:grid-cols-4 dark:border-[#1E293B] dark:bg-[#131C2E]"
      >
        <div className="border-r border-b border-[#E2E8F0] px-3 py-2.5 md:p-4 sm:border-b-0 dark:border-[#1E293B]">
          <div className="text-[11px] font-medium text-[#64748B] md:text-xs dark:text-[#94A3B8]">
            Questions Covered
          </div>
          <div className="font-mono-num mt-0.5 text-lg font-semibold text-[#0F172A] md:mt-1 md:text-2xl dark:text-[#F1F5F9]">
            {metrics.uniqueAnswered}{' '}
            <span className="text-xs font-normal text-[#64748B] md:text-sm dark:text-[#94A3B8]">
              / {metrics.totalBankQuestions}
            </span>
          </div>
        </div>

        <div className="border-b border-[#E2E8F0] px-3 py-2.5 md:p-4 sm:border-r sm:border-b-0 dark:border-[#1E293B]">
          <div className="text-[11px] font-medium text-[#64748B] md:text-xs dark:text-[#94A3B8]">
            Overall Accuracy
          </div>
          <div className="font-mono-num mt-0.5 text-lg font-semibold text-[#0F172A] md:mt-1 md:text-2xl dark:text-[#F1F5F9]">
            {metrics.overallAccuracyPercent}%
          </div>
        </div>

        <div className="border-r border-[#E2E8F0] px-3 py-2.5 md:p-4 dark:border-[#1E293B]">
          <div className="text-[11px] font-medium text-[#64748B] md:text-xs dark:text-[#94A3B8]">
            Chapters Mastered
          </div>
          <div className="font-mono-num mt-0.5 text-lg font-semibold text-[#0F172A] md:mt-1 md:text-2xl dark:text-[#F1F5F9]">
            {metrics.chaptersMastered}{' '}
            <span className="text-xs font-normal text-[#64748B] md:text-sm dark:text-[#94A3B8]">
              / {chapters.length}
            </span>
          </div>
        </div>

        <div className="px-3 py-2.5 md:p-4">
          <div className="text-[11px] font-medium text-[#64748B] md:text-xs dark:text-[#94A3B8]">
            Mistake Bank
          </div>
          <div className="font-mono-num mt-0.5 text-lg font-semibold text-[#0F172A] md:mt-1 md:text-2xl dark:text-[#F1F5F9]">
            {metrics.unresolvedMistakesCount}
          </div>
        </div>
      </section>

      {/* Active Study Reminder Banner */}
      {showReminderBanner && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-3 rounded-xl border border-[#0D9488]/40 bg-[#ECFDF5] px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#14B8A6]/40 dark:bg-[#134E4A]/35"
        >
          <div className="flex items-start gap-2.5">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {buildStudyReminderCopy(dailyStreak).title}
              </p>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                {buildStudyReminderCopy(dailyStreak).body}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onQuickStartPractice}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] dark:bg-[#14B8A6] dark:text-[#0B1120] dark:hover:bg-[#2DD4BF]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Practice Now</span>
            </button>
            <button
              type="button"
              onClick={onDismissReminderBanner}
              aria-label="Dismiss reminder"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-[#475569] hover:text-[#0F172A] dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#CBD5E1]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Daily Streak Tracker & Study Reminder Strip */}
      <section
        aria-label="Daily streak and study reminder"
        className="flex flex-col divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] lg:flex-row lg:items-center lg:justify-between lg:divide-x lg:divide-y-0 dark:divide-[#1E293B] dark:border-[#1E293B] dark:bg-[#131C2E]"
      >
        {/* Daily Streak & 7-Day Consistency */}
        <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4 lg:flex-1 lg:gap-5">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                dailyStreak.studiedToday
                  ? 'bg-[#FFF7ED] text-[#EA580C] dark:bg-[#431407] dark:text-[#FB923C]'
                  : dailyStreak.currentStreakDays > 0
                    ? 'bg-[#FFFBEB] text-[#D97706] dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
                    : 'bg-[#F1F5F9] text-[#64748B] dark:bg-[#1B263B] dark:text-[#94A3B8]'
              }`}
            >
              <Flame className="h-5 w-5" aria-hidden="true" />
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-base font-bold text-[#0F172A] md:text-lg dark:text-[#F1F5F9]">
                  {dailyStreak.currentStreakDays}{' '}
                  {dailyStreak.currentStreakDays === 1 ? 'Day' : 'Days'} Streak
                </span>
                {dailyStreak.goalMetToday && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] dark:text-[#22C55E]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Goal Met
                  </span>
                )}
              </div>
              <p className="font-mono-num text-xs text-[#64748B] dark:text-[#94A3B8]">
                Today: {dailyStreak.todayQuestions}/{dailyStreak.dailyGoalTarget} MCQs · Best:{' '}
                {dailyStreak.longestStreakDays}d
              </p>
            </div>
          </div>

          <div
            className="flex items-center justify-between gap-1.5 sm:justify-end"
            aria-label="Last 7 days study activity"
          >
            {dailyStreak.last7Days.map((day) => {
              const goalMet = day.count >= dailyStreak.dailyGoalTarget;
              const hasActivity = day.count > 0;
              return (
                <div
                  key={day.dateKey}
                  title={`${day.shortLabel} (${day.dateKey}): ${day.count} MCQs`}
                  className="flex flex-col items-center gap-1"
                >
                  <div
                    className={`font-mono-num flex h-7 w-7 items-center justify-center rounded-md text-[11px] font-semibold transition-colors ${
                      goalMet
                        ? 'bg-[#0D9488] text-white dark:bg-[#14B8A6] dark:text-[#0B1120]'
                        : hasActivity
                          ? 'border border-[#0D9488]/60 bg-[#ECFDF5] text-[#0F766E] dark:border-[#14B8A6]/60 dark:bg-[#134E4A]/50 dark:text-[#2DD4BF]'
                          : day.isToday
                            ? 'border border-dashed border-[#94A3B8] bg-[#F8FAFC] text-[#475569] dark:border-[#475569] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                            : 'bg-[#F1F5F9] text-[#94A3B8] dark:bg-[#1B263B] dark:text-[#64748B]'
                    }`}
                  >
                    {hasActivity ? day.count : '0'}
                  </div>
                  <span
                    className={`text-[10px] font-medium ${
                      day.isToday
                        ? 'font-semibold text-[#0D9488] dark:text-[#14B8A6]'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {day.isToday ? 'Today' : day.shortLabel.slice(0, 2)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Study Reminder Notification Controls */}
        <div className="flex flex-col gap-2 p-3.5 sm:p-4 lg:min-w-[370px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleReminder}
              aria-pressed={reminderSettings.enabled}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                reminderSettings.enabled
                  ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E] dark:border-[#14B8A6] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                  : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0D9488] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]'
              }`}
            >
              {reminderSettings.enabled ? (
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Reminder: {reminderSettings.enabled ? 'On' : 'Off'}</span>
            </button>

            <label htmlFor="study-reminder-time" className="sr-only">
              Daily study reminder time
            </label>
            <input
              id="study-reminder-time"
              type="time"
              value={reminderSettings.timeOfDay}
              onChange={(e) => {
                if (e.target.value) {
                  onChangeReminderTime(e.target.value);
                }
              }}
              aria-label="Daily study reminder time"
              className="font-mono-num min-h-[40px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            />

            <label htmlFor="daily-mcq-goal" className="sr-only">
              Daily MCQ goal
            </label>
            <select
              id="daily-mcq-goal"
              value={reminderSettings.dailyGoal}
              onChange={(e) => onChangeDailyGoal(Number(e.target.value))}
              aria-label="Daily MCQ goal"
              className="font-mono-num min-h-[40px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            >
              {DAILY_GOAL_OPTIONS.map((goal) => (
                <option key={goal} value={goal}>
                  Goal: {goal}/day
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onTestReminder}
              className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#475569] transition-colors hover:border-[#0D9488] hover:text-[#0D9488] dark:border-[#334155] dark:bg-[#1B263B] dark:text-[#CBD5E1] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
            >
              Test Alert
            </button>
          </div>

          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            {reminderSettings.enabled
              ? notificationPermission === 'granted'
                ? `Daily browser & in-app alert scheduled for ${reminderSettings.timeOfDay}.`
                : notificationPermission === 'denied'
                  ? `Browser alerts blocked — in-app study reminder active at ${reminderSettings.timeOfDay}.`
                  : `In-app study reminder scheduled for ${reminderSettings.timeOfDay}.`
              : 'Turn on reminders to get alerted when your daily study goal is pending.'}
          </p>
        </div>
      </section>

      {/* Search toolbar */}
      <form onSubmit={handleGlobalSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={chapterFilter}
            onChange={(e) => setChapterFilter(e.target.value)}
            placeholder="Filter chapters or search all 835 MCQs (বাংলা বা English)..."
            aria-label="Filter chapters or search MCQs"
            className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] py-2 pr-4 pl-10 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#F1F5F9] dark:placeholder-[#94A3B8] dark:focus:border-[#14B8A6]"
          />
        </div>
        {chapterFilter.trim().length > 0 && (
          <button
            type="submit"
            className="min-h-[44px] shrink-0 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#0D9488] hover:text-[#0D9488] dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#F1F5F9] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
          >
            Search All 835 MCQs
          </button>
        )}
      </form>

      {/* Chapter Grid */}
      {visibleChapters.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center dark:border-[#1E293B] dark:bg-[#131C2E]">
          <p className="text-sm font-medium text-[#475569] dark:text-[#CBD5E1]">
            No chapter title matched &ldquo;{chapterFilter}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => onOpenGlobalSearch(chapterFilter)}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F766E] dark:bg-[#14B8A6] dark:text-[#0B1120]"
          >
            Search Inside All 835 Questions
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleChapters.map((chapter) => {
            const mastery = masteryByChapterId.get(chapter.id);
            const attempted = mastery?.attemptedQuestions ?? 0;
            const total = chapter.questions.length;
            const coverage = mastery?.coveragePercent ?? 0;
            const accuracy = mastery?.accuracyPercent ?? 0;
            const mistakes = mastery?.mistakeCount ?? 0;

            return (
              <article
                key={chapter.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 transition-colors hover:border-[#CBD5E1] dark:border-[#1E293B] dark:bg-[#131C2E] dark:hover:border-[#334155]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span className="font-mono-num font-semibold text-[#0D9488] dark:text-[#14B8A6]">
                      অধ্যায় {chapter.numberLabel}
                    </span>
                    <span className="font-mono-num">
                      পৃষ্ঠা {chapter.bookPages} · {total} MCQs
                    </span>
                  </div>

                  <h2 className="mt-2 text-base leading-snug font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {chapter.title}
                  </h2>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                    {chapter.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span className="font-mono-num">
                      {attempted}/{total} answered
                      {attempted > 0 ? ` · ${accuracy}% acc` : ''}
                    </span>
                    {mistakes > 0 && (
                      <span className="font-mono-num font-medium text-[#DC2626] dark:text-[#F87171]">
                        {mistakes} wrong
                      </span>
                    )}
                  </div>

                  <div
                    className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full bg-[#0D9488] transition-all duration-300 dark:bg-[#14B8A6]"
                      style={{ width: `${Math.min(100, coverage)}%` }}
                    />
                  </div>

                  <div className="mt-3.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartChapterQuiz(chapter)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:bg-[#14B8A6] dark:text-[#0B1120] dark:hover:bg-[#2DD4BF]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Start Quiz</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onBrowseChapter(chapter.id)}
                      aria-label={`Browse all MCQs in ${chapter.title}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:border-[#0D9488] hover:text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-[#334155] dark:bg-[#1B263B] dark:text-[#F1F5F9] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
                    >
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      <span>Browse</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
