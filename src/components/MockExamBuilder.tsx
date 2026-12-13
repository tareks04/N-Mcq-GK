import { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import type { Chapter, QuizConfig } from '../types/quiz';
import { generateMockExamQuestions } from '../utils/quizEngine';

interface MockExamBuilderProps {
  chapters: readonly Chapter[];
  defaultNegativeMarking: boolean;
  onLaunchMockExam: (config: QuizConfig) => void;
}

const QUESTION_PRESETS = [15, 30, 50, 100] as const;
const TIME_OPTIONS: Array<{ label: string; seconds: number | null }> = [
  { label: 'Untimed', seconds: null },
  { label: '10 min', seconds: 600 },
  { label: '30 min', seconds: 1800 },
  { label: '60 min', seconds: 3600 },
];

export function MockExamBuilder({
  chapters,
  defaultNegativeMarking,
  onLaunchMockExam,
}: MockExamBuilderProps) {
  const [selectedChapterIds, setSelectedChapterIds] = useState<number[]>(() =>
    chapters.map((c) => c.id),
  );
  const [questionCount, setQuestionCount] = useState<number>(50);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState<number | null>(1800);
  const [negativeMarking, setNegativeMarking] = useState<boolean>(defaultNegativeMarking);

  const availableCount = useMemo(() => {
    const idSet = new Set(selectedChapterIds);
    return chapters
      .filter((ch) => idSet.has(ch.id))
      .reduce((acc, ch) => acc + ch.questions.length, 0);
  }, [chapters, selectedChapterIds]);

  const effectiveCount = Math.min(questionCount, availableCount);

  const toggleChapter = (chapterId: number) => {
    setSelectedChapterIds((prev) =>
      prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId].sort((a, b) => a - b),
    );
  };

  const handleLaunch = () => {
    if (selectedChapterIds.length === 0 || availableCount === 0) {
      return;
    }
    const sampled = generateMockExamQuestions(
      chapters,
      selectedChapterIds,
      effectiveCount,
    );
    const title =
      selectedChapterIds.length === chapters.length
        ? `Full Syllabus Mock (${sampled.length} MCQs)`
        : `Custom Mock (${selectedChapterIds.length} Chapters · ${sampled.length} MCQs)`;

    onLaunchMockExam({
      mode: 'mock',
      title,
      chapterIds: selectedChapterIds,
      questionIds: sampled.map((q) => q.id),
      negativeMarking,
      timeLimitSeconds,
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#0D9488] uppercase dark:text-[#14B8A6]">
          Timed Admission Simulation
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          Custom Mock Exam Builder
        </h1>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
          Combine chapters into a balanced mixed MCQ test with optional timer and -0.25 negative marking.
        </p>
      </div>

      {/* Controls Card */}
      <div className="space-y-6 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 dark:border-[#1E293B] dark:bg-[#131C2E]">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Question Count */}
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#94A3B8]">
              Number of MCQs
            </h2>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {QUESTION_PRESETS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setQuestionCount(count)}
                  aria-pressed={questionCount === count}
                  className={`font-mono-num min-h-[44px] rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                    questionCount === count
                      ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E] dark:border-[#14B8A6] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]'
                  }`}
                >
                  {count} MCQs
                </button>
              ))}
            </div>
          </div>

          {/* Time Limit */}
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#94A3B8]">
              Time Limit
            </h2>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setTimeLimitSeconds(opt.seconds)}
                  aria-pressed={timeLimitSeconds === opt.seconds}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                    timeLimitSeconds === opt.seconds
                      ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E] dark:border-[#14B8A6] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Marking Rule */}
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#94A3B8]">
              Scoring Rule
            </h2>
            <div className="mt-2.5 space-y-2">
              <button
                type="button"
                onClick={() => setNegativeMarking(true)}
                aria-pressed={negativeMarking}
                className={`min-h-[44px] w-full rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors ${
                  negativeMarking
                    ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E] dark:border-[#14B8A6] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]'
                }`}
              >
                Standard Medical (-0.25)
              </button>
              <button
                type="button"
                onClick={() => setNegativeMarking(false)}
                aria-pressed={!negativeMarking}
                className={`min-h-[44px] w-full rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors ${
                  !negativeMarking
                    ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E] dark:border-[#14B8A6] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]'
                }`}
              >
                No Negative Penalty
              </button>
            </div>
          </div>
        </div>

        {/* Chapter Checkboxes */}
        <div className="border-t border-[#E2E8F0] pt-5 dark:border-[#1E293B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Select Chapters ({selectedChapterIds.length} / {chapters.length})
              </h2>
              <p className="font-mono-num text-xs text-[#64748B] dark:text-[#94A3B8]">
                Pool size: {availableCount} MCQs available
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedChapterIds(chapters.map((c) => c.id))}
                className="min-h-[36px] rounded-lg border border-[#CBD5E1] px-3 py-1 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] dark:border-[#334155] dark:text-[#F1F5F9]"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedChapterIds([])}
                className="min-h-[36px] rounded-lg border border-[#CBD5E1] px-3 py-1 text-xs font-semibold text-[#475569] hover:text-[#0F172A] dark:border-[#334155] dark:text-[#CBD5E1]"
              >
                Clear All
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {chapters.map((chapter) => {
              const checked = selectedChapterIds.includes(chapter.id);
              const inputId = `mock-ch-${chapter.id}`;
              return (
                <label
                  key={chapter.id}
                  htmlFor={inputId}
                  className={`flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    checked
                      ? 'border-[#0D9488]/60 bg-[#ECFDF5]/60 text-[#0F172A] dark:border-[#14B8A6]/60 dark:bg-[#134E4A]/25 dark:text-[#F1F5F9]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#94A3B8]'
                  }`}
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleChapter(chapter.id)}
                    className="h-4 w-4 accent-[#0D9488]"
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {chapter.numberLabel}. {chapter.title}
                  </span>
                  <span className="font-mono-num shrink-0 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {chapter.questions.length}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Launch Footer */}
        <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:items-center dark:border-[#1E293B]">
          <div className="text-sm text-[#475569] dark:text-[#CBD5E1]">
            Ready to launch{' '}
            <span className="font-mono-num font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {effectiveCount}
            </span>{' '}
            balanced MCQs from{' '}
            <span className="font-mono-num font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {selectedChapterIds.length}
            </span>{' '}
            chapters.
          </div>

          <button
            type="button"
            disabled={effectiveCount === 0}
            onClick={handleLaunch}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#14B8A6] dark:text-[#0B1120] dark:hover:bg-[#2DD4BF]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Launch Mock Exam</span>
          </button>
        </div>
      </div>
    </div>
  );
}
