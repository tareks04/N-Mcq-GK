import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Moon,
  Play,
  Search,
  Sun,
} from 'lucide-react';
import type { Chapter } from '../types/quiz';
import type {
  ChapterMasterySummary,
  OverallStudyMetrics,
} from '../utils/quizEngine';
import type { ThemeMode } from '../utils/storage';

interface ChaptersHubProps {
  chapters: readonly Chapter[];
  chapterMastery: readonly ChapterMasterySummary[];
  metrics: OverallStudyMetrics;
  negativeMarking: boolean;
  onToggleNegativeMarking: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartChapterQuiz: (chapter: Chapter) => void;
  onBrowseChapter: (chapterId: number) => void;
  onOpenMistakes: () => void;
  onOpenGlobalSearch: (query: string) => void;
}

export function ChaptersHub({
  chapters,
  chapterMastery,
  metrics,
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
