import { useRef } from 'react';
import { Play, Trash2 } from 'lucide-react';
import type { Chapter, StudyProgress } from '../types/quiz';
import {
  formatDuration,
  formatShortDate,
  type ChapterMasterySummary,
  type OverallStudyMetrics,
} from '../utils/quizEngine';
import { ReadinessCard } from './ReadinessCard';

interface ScoreTrackerProps {
  chapters: readonly Chapter[];
  chapterMastery: readonly ChapterMasterySummary[];
  metrics: OverallStudyMetrics;
  progress: StudyProgress;
  onStartChapterQuiz: (chapter: Chapter) => void;
  onPracticeWeakestChapters: (chapterIds: number[]) => void;
  onResetProgress: () => void;
}

export function ScoreTracker({
  chapters,
  chapterMastery,
  metrics,
  progress,
  onStartChapterQuiz,
  onPracticeWeakestChapters,
  onResetProgress,
}: ScoreTrackerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const chapterById = new Map(chapters.map((c) => [c.id, c]));

  const weakestChapters = [...chapterMastery]
    .filter((c) => c.attemptedQuestions > 0 && c.accuracyPercent < 75)
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent)
    .slice(0, 5);

  const handleConfirmReset = () => {
    dialogRef.current?.close();
    onResetProgress();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#0D9488] uppercase dark:text-[#14B8A6]">
            Score History &amp; Chapter Mastery
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Progress &amp; Score Tracker
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
            Track accuracy across all 18 chapters, inspect past quiz scores, and target weak chapters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {weakestChapters.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onPracticeWeakestChapters(weakestChapters.map((c) => c.chapterId))
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F766E] dark:bg-[#14B8A6] dark:text-[#0B1120]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Practice Weakest Chapters</span>
            </button>
          )}

          {metrics.uniqueAnswered > 0 && (
            <button
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-sm font-semibold text-[#DC2626] hover:bg-[#FEE2E2] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#F87171]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Reset Progress</span>
            </button>
          )}
        </div>
      </div>

      {/* Overall KPI Strip */}
      <section
        aria-label="Cumulative statistics"
        className="grid grid-cols-2 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] sm:grid-cols-4 dark:border-[#1E293B] dark:bg-[#131C2E]"
      >
        <div className="border-r border-b border-[#E2E8F0] p-4 sm:border-b-0 dark:border-[#1E293B]">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Quizzes Completed
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {metrics.totalAttempts}
          </div>
        </div>
        <div className="border-b border-[#E2E8F0] p-4 sm:border-r sm:border-b-0 dark:border-[#1E293B]">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Unique MCQs Solved
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {metrics.uniqueAnswered} / {metrics.totalBankQuestions}
          </div>
        </div>
        <div className="border-r border-[#E2E8F0] p-4 dark:border-[#1E293B]">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Cumulative Accuracy
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#0D9488] dark:text-[#14B8A6]">
            {metrics.overallAccuracyPercent}%
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Unresolved Mistakes
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#DC2626] dark:text-[#F87171]">
            {metrics.unresolvedMistakesCount}
          </div>
        </div>
      </section>

      {/* Gemini Readiness Card */}
      <ReadinessCard
        title="Overall Exam Readiness Assessment"
        subtitle="Calibrated assessment across all chapters you have attempted so far."
        payload={{
          overallSummary: {
            totalAttempts: metrics.totalAttempts,
            uniqueAnswered: metrics.uniqueAnswered,
            totalBankQuestions: metrics.totalBankQuestions,
            overallAccuracyPercent: metrics.overallAccuracyPercent,
            unresolvedMistakesCount: metrics.unresolvedMistakesCount,
            chaptersAttempted: metrics.chaptersAttempted,
            totalChapters: chapters.length,
            weakestChapters: weakestChapters.map((c) => ({
              title: c.title,
              accuracyPercent: c.accuracyPercent,
              attempted: c.attemptedQuestions,
            })),
          },
        }}
      />

      {/* Recent Attempts Table */}
      <section
        aria-label="Recent quiz attempts"
        className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] dark:border-[#1E293B] dark:bg-[#131C2E]"
      >
        <div className="border-b border-[#E2E8F0] px-5 py-4 dark:border-[#1E293B]">
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Recent Quiz Attempts
          </h2>
        </div>

        {progress.attempts.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
            No completed quizzes yet. Start any chapter quiz or mock exam to record your scores.
          </div>
        ) : (
          <>
            {/* Mobile Attempt List */}
            <div className="divide-y divide-[#E2E8F0] md:hidden dark:divide-[#1E293B]">
              {progress.attempts.slice(0, 15).map((attempt) => (
                <div key={`m-${attempt.id}`} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {attempt.title}
                    </div>
                    <div className="font-mono-num shrink-0 text-sm font-bold text-[#0D9488] dark:text-[#14B8A6]">
                      {attempt.accuracyPercent}%
                    </div>
                  </div>
                  <div className="font-mono-num mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span>
                      Score {attempt.netScore}/{attempt.totalQuestions} · {attempt.correctCount}R/{attempt.wrongCount}W
                    </span>
                    <span>
                      {formatDuration(attempt.durationSeconds)} · {formatShortDate(attempt.completedAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Attempt Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#64748B] uppercase dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#94A3B8]">
                  <tr>
                    <th className="px-5 py-3">Quiz</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Accuracy</th>
                    <th className="px-4 py-3">Right / Wrong</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-5 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {progress.attempts.slice(0, 15).map((attempt) => (
                    <tr
                      key={attempt.id}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-[#1B263B]/50"
                    >
                      <td className="px-5 py-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {attempt.title}
                      </td>
                      <td className="font-mono-num px-4 py-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {attempt.netScore} / {attempt.totalQuestions}
                      </td>
                      <td className="font-mono-num px-4 py-3 font-semibold text-[#0D9488] dark:text-[#14B8A6]">
                        {attempt.accuracyPercent}%
                      </td>
                      <td className="font-mono-num px-4 py-3 text-xs text-[#475569] dark:text-[#CBD5E1]">
                        {attempt.correctCount} right · {attempt.wrongCount} wrong
                      </td>
                      <td className="font-mono-num px-4 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {formatDuration(attempt.durationSeconds)}
                      </td>
                      <td className="font-mono-num px-5 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {formatShortDate(attempt.completedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Per-Chapter Mastery */}
      <section
        aria-label="Chapter-by-chapter mastery"
        className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] dark:border-[#1E293B] dark:bg-[#131C2E]"
      >
        <div className="border-b border-[#E2E8F0] px-5 py-4 dark:border-[#1E293B]">
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Chapter-Wise Mastery Breakdown (18 Chapters)
          </h2>
        </div>

        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          {chapterMastery.map((item) => {
            const chapter = chapterById.get(item.chapterId);
            return (
              <div
                key={item.chapterId}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-semibold text-[#0D9488] dark:text-[#14B8A6]">
                      অধ্যায় {item.numberLabel}
                    </span>
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {item.title}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3">
                    <div
                      className="h-1.5 w-36 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full bg-[#0D9488] dark:bg-[#14B8A6]"
                        style={{ width: `${Math.min(100, item.coveragePercent)}%` }}
                      />
                    </div>
                    <span className="font-mono-num text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {item.attemptedQuestions}/{item.totalQuestions} solved ·{' '}
                      {item.attemptedQuestions > 0 ? `${item.accuracyPercent}% acc` : 'Not started'}
                    </span>
                  </div>
                </div>

                {chapter && (
                  <button
                    type="button"
                    onClick={() => onStartChapterQuiz(chapter)}
                    className="min-h-[40px] shrink-0 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] dark:border-[#334155] dark:bg-[#1B263B] dark:text-[#F1F5F9] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
                  >
                    Drill Chapter
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Native Confirm Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="reset-dialog-title"
        className="m-auto w-[min(92vw,420px)] rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 text-[#0F172A] shadow-xl backdrop:bg-black/50 dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#F1F5F9]"
      >
        <h2 id="reset-dialog-title" className="font-display text-lg font-bold">
          Reset All Study Progress?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
          This clears your quiz history, chapter mastery counts, mistake bank, and bookmarks from this browser.
        </p>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-medium text-[#0F172A] dark:border-[#334155] dark:text-[#F1F5F9]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmReset}
            className="min-h-[44px] rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
          >
            Reset Progress
          </button>
        </div>
      </dialog>
    </div>
  );
}
