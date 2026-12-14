import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Chapter, McqQuestion, QuizAttempt } from '../types/quiz';
import {
  MISTAKE_CLEAR_STREAK_REQUIRED,
  OPTION_LABELS_BN,
  formatDuration,
  type OverallStudyMetrics,
} from '../utils/quizEngine';
import { ReadinessCard } from './ReadinessCard';

interface QuizResultsProps {
  attempt: QuizAttempt;
  questions: readonly McqQuestion[];
  chapterById: Record<number, Chapter>;
  overallMetrics: OverallStudyMetrics;
  mistakeIds: readonly string[];
  mistakeStreaks: Record<string, number>;
  bookmarkIds: readonly string[];
  onToggleBookmark: (questionId: string) => void;
  onRetryMistakes: (wrongQuestionIds: string[]) => void;
  onRetakeQuiz: () => void;
  onBackToChapters: () => void;
}

type ReviewFilter = 'all' | 'incorrect' | 'correct' | 'skipped';

export function QuizResults({
  attempt,
  questions,
  chapterById,
  overallMetrics,
  mistakeIds,
  mistakeStreaks,
  bookmarkIds,
  onToggleBookmark,
  onRetryMistakes,
  onRetakeQuiz,
  onBackToChapters,
}: QuizResultsProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const answerByQId = useMemo(
    () => new Map(attempt.answers.map((ans) => [ans.questionId, ans])),
    [attempt.answers],
  );

  const wrongQuestionIds = useMemo(
    () => attempt.answers.filter((a) => !a.isCorrect).map((a) => a.questionId),
    [attempt.answers],
  );

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const ans = answerByQId.get(q.id);
      if (filter === 'incorrect') return ans !== undefined && !ans.isCorrect;
      if (filter === 'correct') return ans !== undefined && ans.isCorrect;
      if (filter === 'skipped') return ans === undefined;
      return true;
    });
  }, [questions, answerByQId, filter]);

  const weakChapterTitles = useMemo(() => {
    const byChap = new Map<number, { right: number; total: number }>();
    for (const ans of attempt.answers) {
      const prev = byChap.get(ans.chapterId) ?? { right: 0, total: 0 };
      byChap.set(ans.chapterId, {
        right: prev.right + (ans.isCorrect ? 1 : 0),
        total: prev.total + 1,
      });
    }
    return Array.from(byChap.entries())
      .filter(([, stat]) => stat.total > 0 && stat.right / stat.total < 0.7)
      .map(([cid]) => chapterById[cid]?.title)
      .filter((title): title is string => Boolean(title));
  }, [attempt.answers, chapterById]);

  const deduction = attempt.negativeMarking
    ? Math.round(attempt.wrongCount * 0.25 * 100) / 100
    : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#0D9488] uppercase dark:text-[#14B8A6]">
            Session Complete
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {attempt.title}
          </h1>
          <p className="font-mono-num mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {attempt.totalQuestions} MCQs · Duration {formatDuration(attempt.durationSeconds)} ·{' '}
            {attempt.negativeMarking ? `-0.25 penalty applied (-${deduction})` : 'No negative marking'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {wrongQuestionIds.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryMistakes(wrongQuestionIds)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F766E] dark:bg-[#14B8A6] dark:text-[#0B1120] dark:hover:bg-[#2DD4BF]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry Mistakes ({wrongQuestionIds.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRetakeQuiz}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#0D9488] dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#F1F5F9]"
          >
            Retake
          </button>
          <button
            type="button"
            onClick={onBackToChapters}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#CBD5E1] dark:hover:text-[#F1F5F9]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Chapters</span>
          </button>
        </div>
      </div>

      {/* Score Strip */}
      <section
        aria-label="Session score breakdown"
        className="grid grid-cols-2 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] sm:grid-cols-5 sm:divide-x sm:divide-y-0 dark:divide-[#1E293B] dark:border-[#1E293B] dark:bg-[#131C2E]"
      >
        <div className="p-4">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Net Score
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {attempt.netScore}
            <span className="text-sm font-normal text-[#64748B] dark:text-[#94A3B8]">
              /{attempt.totalQuestions}
            </span>
          </div>
        </div>

        <div className="border-l border-[#E2E8F0] p-4 sm:border-l-0 dark:border-[#1E293B]">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Accuracy
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#0D9488] dark:text-[#14B8A6]">
            {attempt.accuracyPercent}%
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Correct
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#16A34A] dark:text-[#22C55E]">
            {attempt.correctCount}
          </div>
        </div>

        <div className="border-l border-[#E2E8F0] p-4 sm:border-l-0 dark:border-[#1E293B]">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Wrong
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#DC2626] dark:text-[#F87171]">
            {attempt.wrongCount}
          </div>
        </div>

        <div className="col-span-2 p-4 sm:col-span-1">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Skipped
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#475569] dark:text-[#CBD5E1]">
            {attempt.skippedCount}
          </div>
        </div>
      </section>

      {/* Calibrated Readiness Evaluation (Gemini Decisions API) */}
      <ReadinessCard
        title="Calibrated Exam Readiness Evaluation"
        subtitle="Uses your session score, -0.25 penalty impact, and cumulative progress to score readiness and recommend your next step."
        payload={{
          sessionSummary: {
            title: attempt.title,
            mode: attempt.mode,
            totalQuestions: attempt.totalQuestions,
            correctCount: attempt.correctCount,
            wrongCount: attempt.wrongCount,
            skippedCount: attempt.skippedCount,
            netScore: attempt.netScore,
            accuracyPercent: attempt.accuracyPercent,
            negativeMarking: attempt.negativeMarking,
            durationSeconds: attempt.durationSeconds,
            weakChapterTitles,
          },
          overallSummary: {
            totalAttempts: overallMetrics.totalAttempts,
            uniqueAnswered: overallMetrics.uniqueAnswered,
            totalBankQuestions: overallMetrics.totalBankQuestions,
            overallAccuracyPercent: overallMetrics.overallAccuracyPercent,
            unresolvedMistakesCount: overallMetrics.unresolvedMistakesCount,
            chaptersAttempted: overallMetrics.chaptersAttempted,
            totalChapters: 18,
          },
        }}
      />

      {/* Question Review */}
      <section aria-label="Question review" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Question &amp; Explanation Review
          </h2>

          <div
            role="group"
            aria-label="Filter reviewed questions"
            className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-1 dark:border-[#1E293B] dark:bg-[#0B1120]"
          >
            {(
              [
                ['all', `All (${questions.length})`],
                ['incorrect', `Wrong (${attempt.wrongCount})`],
                ['correct', `Right (${attempt.correctCount})`],
                ['skipped', `Skipped (${attempt.skippedCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  filter === key
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs dark:bg-[#131C2E] dark:text-[#F1F5F9]'
                    : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 text-center text-sm text-[#64748B] dark:border-[#1E293B] dark:bg-[#131C2E] dark:text-[#94A3B8]">
            No questions match this filter in the current session.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredQuestions.map((q) => {
              const ans = answerByQId.get(q.id);
              const isBookmarked = bookmarkIds.includes(q.id);
              const isInMistakes = mistakeIds.includes(q.id);
              const streak = isInMistakes ? (mistakeStreaks[q.id] ?? 0) : 0;
              const chap = chapterById[q.chapterId];

              return (
                <article
                  key={q.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#1E293B] dark:bg-[#131C2E]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      <span className="font-mono-num font-semibold text-[#0D9488] dark:text-[#14B8A6]">
                        Q{q.number}
                      </span>
                      {chap && <span> · {chap.title}</span>}
                      {q.source && <span> · {q.source}</span>}
                      {isInMistakes && (
                        <span className="font-mono-num ml-1.5 font-semibold text-[#D97706] dark:text-[#FBBF24]">
                          · Mistake streak {streak}/{MISTAKE_CLEAR_STREAK_REQUIRED}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {ans ? (
                        ans.isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] dark:text-[#22C55E]">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            {isInMistakes
                              ? `Right (${streak}/${MISTAKE_CLEAR_STREAK_REQUIRED})`
                              : 'Correct'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] dark:text-[#F87171]">
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            Incorrect
                          </span>
                        )
                      ) : (
                        <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                          Skipped
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onToggleBookmark(q.id)}
                        aria-pressed={isBookmarked}
                        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                        className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border ${
                          isBookmarked
                            ? 'border-[#D97706] bg-[#FFFBEB] text-[#D97706] dark:border-[#FBBF24] dark:bg-[#451A03]/40 dark:text-[#FBBF24]'
                            : 'border-[#E2E8F0] text-[#64748B] dark:border-[#334155] dark:text-[#94A3B8]'
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-2 text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {q.question}
                  </h3>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, idx) => {
                      const isCorrectOpt = idx === q.correctIndex;
                      const isUserWrong = ans && !ans.isCorrect && ans.selectedIndex === idx;
                      return (
                        <div
                          key={`${q.id}-rev-${idx}`}
                          className={`rounded-lg border px-3 py-2 text-sm ${
                            isCorrectOpt
                              ? 'border-[#16A34A] bg-[#ECFDF5] font-medium text-[#065F46] dark:border-[#22C55E] dark:bg-[#052E16]/40 dark:text-[#DCFCE7]'
                              : isUserWrong
                                ? 'border-[#DC2626] bg-[#FEF2F2] font-medium text-[#991B1B] dark:border-[#F87171] dark:bg-[#450A0A]/40 dark:text-[#FEE2E2]'
                                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                          }`}
                        >
                          <span className="font-semibold">{OPTION_LABELS_BN[idx]}.</span> {opt}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#F8FAFC] p-3 text-sm text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F1F5F9]">
                    <Lightbulb
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">
                      <span className="font-semibold">ব্যাখ্যা: </span>
                      {q.explanation}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
