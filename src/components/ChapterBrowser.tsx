import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Play,
  Search,
} from 'lucide-react';
import type { Chapter, McqQuestion } from '../types/quiz';
import { OPTION_LABELS_BN, filterQuestions } from '../utils/quizEngine';

interface ChapterBrowserProps {
  chapters: readonly Chapter[];
  allQuestions: readonly McqQuestion[];
  chapterById: Record<number, Chapter>;
  initialChapterId: number | 'all';
  initialQuery: string;
  bookmarkIds: readonly string[];
  onToggleBookmark: (questionId: string) => void;
  onStartChapterQuiz: (chapter: Chapter) => void;
}

const PAGE_SIZE = 25;

export function ChapterBrowser({
  chapters,
  allQuestions,
  chapterById,
  initialChapterId,
  initialQuery,
  bookmarkIds,
  onToggleBookmark,
  onStartChapterQuiz,
}: ChapterBrowserProps) {
  const [selectedChapterId, setSelectedChapterId] = useState<number | 'all'>(initialChapterId);
  const [query, setQuery] = useState(initialQuery);
  const [revealAll, setRevealAll] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedChapterId(initialChapterId);
    setPage(1);
  }, [initialChapterId]);

  useEffect(() => {
    setQuery(initialQuery);
    setPage(1);
  }, [initialQuery]);

  const filtered = useMemo(
    () => filterQuestions(allQuestions, query, selectedChapterId),
    [allQuestions, query, selectedChapterId],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const selectedChapter =
    selectedChapterId !== 'all' ? chapterById[selectedChapterId] : undefined;

  const toggleRevealSingle = (questionId: string) => {
    setRevealedIds((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#0D9488] uppercase dark:text-[#14B8A6]">
            Full Question Bank
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Browse All {allQuestions.length} MCQs
          </h1>
        </div>

        {selectedChapter && (
          <button
            type="button"
            onClick={() => onStartChapterQuiz(selectedChapter)}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F766E] dark:bg-[#14B8A6] dark:text-[#0B1120]"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Quiz This Chapter ({selectedChapter.questions.length})</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:grid-cols-12 dark:border-[#1E293B] dark:bg-[#131C2E]">
        <div className="sm:col-span-5">
          <label htmlFor="chapter-filter-select" className="sr-only">
            Filter by chapter
          </label>
          <select
            id="chapter-filter-select"
            value={selectedChapterId === 'all' ? 'all' : String(selectedChapterId)}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedChapterId(val === 'all' ? 'all' : Number(val));
              setPage(1);
            }}
            className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
          >
            <option value="all">All 18 Chapters ({allQuestions.length} MCQs)</option>
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.numberLabel}. {ch.title} ({ch.questions.length})
              </option>
            ))}
          </select>
        </div>

        <div className="relative sm:col-span-4">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search text or explanation..."
            aria-label="Search MCQs by keyword"
            className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] py-2 pr-3 pl-9 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="button"
            onClick={() => setRevealAll((prev) => !prev)}
            aria-pressed={revealAll}
            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              revealAll
                ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E] dark:border-[#14B8A6] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]'
            }`}
          >
            {revealAll ? (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                <span>Hide Answers</span>
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Show All Answers</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Pagination Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
        <span className="font-mono-num">
          Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} matching MCQs
        </span>
        {totalPages > 1 && (
          <span className="font-mono-num">
            Page {safePage} of {totalPages}
          </span>
        )}
      </div>

      {/* Paginated MCQ List */}
      {pageItems.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center text-sm text-[#64748B] dark:border-[#1E293B] dark:bg-[#131C2E] dark:text-[#94A3B8]">
          No questions matched your current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {pageItems.map((q) => {
            const isRevealed = revealAll || Boolean(revealedIds[q.id]);
            const isBookmarked = bookmarkIds.includes(q.id);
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
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRevealSingle(q.id)}
                      className="min-h-[36px] rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] dark:border-[#334155] dark:text-[#F1F5F9]"
                    >
                      {isRevealed ? 'Hide Answer' : 'Show Answer'}
                    </button>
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

                <h2 className="mt-2 text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {q.question}
                </h2>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, idx) => {
                    const isCorrect = isRevealed && idx === q.correctIndex;
                    return (
                      <div
                        key={`${q.id}-br-${idx}`}
                        className={`rounded-lg border px-3 py-2 text-sm ${
                          isCorrect
                            ? 'border-[#16A34A] bg-[#ECFDF5] font-semibold text-[#065F46] dark:border-[#22C55E] dark:bg-[#052E16]/40 dark:text-[#DCFCE7]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                        }`}
                      >
                        <span className="font-semibold">{OPTION_LABELS_BN[idx]}.</span> {opt}
                      </div>
                    );
                  })}
                </div>

                {isRevealed && (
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
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#0F172A] disabled:opacity-45 dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#F1F5F9]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <span className="font-mono-num text-sm font-medium text-[#475569] dark:text-[#CBD5E1]">
            {safePage} / {totalPages}
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#0F172A] disabled:opacity-45 dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#F1F5F9]"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
