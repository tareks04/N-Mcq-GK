import { useState } from 'react';
import { Bookmark, Lightbulb, Play } from 'lucide-react';
import type { Chapter, McqQuestion } from '../types/quiz';
import { MISTAKE_CLEAR_STREAK_REQUIRED, OPTION_LABELS_BN } from '../utils/quizEngine';

interface MistakesBookmarksProps {
  mistakeQuestions: readonly McqQuestion[];
  mistakeStreaks: Record<string, number>;
  bookmarkQuestions: readonly McqQuestion[];
  chapterById: Record<number, Chapter>;
  onStartMistakesQuiz: (questionIds: string[]) => void;
  onStartBookmarksQuiz: (questionIds: string[]) => void;
  onToggleBookmark: (questionId: string) => void;
}

export function MistakesBookmarks({
  mistakeQuestions,
  mistakeStreaks,
  bookmarkQuestions,
  chapterById,
  onStartMistakesQuiz,
  onStartBookmarksQuiz,
  onToggleBookmark,
}: MistakesBookmarksProps) {
  const [activeTab, setActiveTab] = useState<'mistakes' | 'bookmarks'>('mistakes');

  const items = activeTab === 'mistakes' ? mistakeQuestions : bookmarkQuestions;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#0D9488] uppercase dark:text-[#14B8A6]">
            Targeted Remediation
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Mistakes &amp; Bookmarked MCQs
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
            Every wrong answer stays here until you answer it correctly {MISTAKE_CLEAR_STREAK_REQUIRED} times in a row without any mistake in between.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() =>
              activeTab === 'mistakes'
                ? onStartMistakesQuiz(mistakeQuestions.map((q) => q.id))
                : onStartBookmarksQuiz(bookmarkQuestions.map((q) => q.id))
            }
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F766E] dark:bg-[#14B8A6] dark:text-[#0B1120]"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>
              {activeTab === 'mistakes'
                ? `Practice Mistakes (${mistakeQuestions.length})`
                : `Quiz Bookmarks (${bookmarkQuestions.length})`}
            </span>
          </button>
        )}
      </div>

      {/* Tab Switcher */}
      <div
        role="tablist"
        aria-label="Saved question collections"
        className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-1 dark:border-[#1E293B] dark:bg-[#0B1120]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'mistakes'}
          onClick={() => setActiveTab('mistakes')}
          className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
            activeTab === 'mistakes'
              ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs dark:bg-[#131C2E] dark:text-[#F1F5F9]'
              : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
          }`}
        >
          Mistake Bank ({mistakeQuestions.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bookmarks'}
          onClick={() => setActiveTab('bookmarks')}
          className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
            activeTab === 'bookmarks'
              ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs dark:bg-[#131C2E] dark:text-[#F1F5F9]'
              : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
          }`}
        >
          Bookmarked ({bookmarkQuestions.length})
        </button>
      </div>

      {/* Empty State or List */}
      {items.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center dark:border-[#1E293B] dark:bg-[#131C2E]">
          <p className="text-sm font-medium text-[#475569] dark:text-[#CBD5E1]">
            {activeTab === 'mistakes'
              ? 'Your mistake bank is clear. Incorrect answers during any quiz will appear here with instant explanations.'
              : 'No bookmarked questions yet. Use the bookmark icon during any quiz or while browsing chapters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((q) => {
            const chap = chapterById[q.chapterId];
            const streak = Math.max(0, Math.min(MISTAKE_CLEAR_STREAK_REQUIRED - 1, mistakeStreaks[q.id] ?? 0));
            return (
              <article
                key={q.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#1E293B] dark:bg-[#131C2E]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span className="font-mono-num font-semibold text-[#0D9488] dark:text-[#14B8A6]">
                      Q{q.number}
                    </span>
                    {chap && <span> · {chap.title}</span>}
                    {q.source && <span> · {q.source}</span>}
                  </div>

                  <div className="flex items-center gap-2">
                    {activeTab === 'mistakes' ? (
                      <div
                        aria-label={`Recovery streak ${streak} of ${MISTAKE_CLEAR_STREAK_REQUIRED} consecutive correct answers`}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#475569] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#CBD5E1]"
                      >
                        <span className="flex items-center gap-1" aria-hidden="true">
                          {[0, 1, 2].map((step) => (
                            <span
                              key={step}
                              className={`h-2 w-3.5 rounded-xs ${
                                step < streak
                                  ? 'bg-[#16A34A] dark:bg-[#22C55E]'
                                  : 'bg-[#CBD5E1] dark:bg-[#334155]'
                              }`}
                            />
                          ))}
                        </span>
                        <span className="font-mono-num">
                          {streak}/{MISTAKE_CLEAR_STREAK_REQUIRED} serial correct
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(q.id)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-1 text-xs font-semibold text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626] dark:border-[#334155] dark:text-[#CBD5E1]"
                      >
                        <Bookmark className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="mt-2 text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {q.question}
                </h2>

                <div className="mt-3 rounded-lg border border-[#86EFAC] bg-[#ECFDF5] px-3.5 py-2 text-sm font-medium text-[#065F46] dark:border-[#166534] dark:bg-[#052E16]/40 dark:text-[#DCFCE7]">
                  সঠিক উত্তর: ({OPTION_LABELS_BN[q.correctIndex]}){' '}
                  {q.options[q.correctIndex]}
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
    </div>
  );
}
