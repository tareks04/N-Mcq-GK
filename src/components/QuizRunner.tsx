import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Flag,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import type { AnswerRecord, Chapter, McqQuestion, QuizConfig } from '../types/quiz';
import { OPTION_LABELS_BN, formatDuration } from '../utils/quizEngine';

interface QuizRunnerProps {
  config: QuizConfig;
  questions: readonly McqQuestion[];
  chapterById: Record<number, Chapter>;
  bookmarkIds: readonly string[];
  onToggleBookmark: (questionId: string) => void;
  onFinishQuiz: (
    answersByQuestionId: Record<string, AnswerRecord>,
    durationSeconds: number,
  ) => void;
  onExitQuiz: () => void;
}

export function QuizRunner({
  config,
  questions,
  chapterById,
  bookmarkIds,
  onToggleBookmark,
  onFinishQuiz,
  onExitQuiz,
}: QuizRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersById, setAnswersById] = useState<Record<string, AnswerRecord>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const finishedRef = useRef(false);
  const answersRef = useRef(answersById);
  answersRef.current = answersById;

  const total = questions.length;
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answersById).length;
  const correctCount = Object.values(answersById).filter((a) => a.isCorrect).length;
  const wrongCount = answeredCount - correctCount;

  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (
          config.timeLimitSeconds !== null &&
          next >= config.timeLimitSeconds &&
          !finishedRef.current
        ) {
          finishedRef.current = true;
          window.clearInterval(interval);
          onFinishQuiz(answersRef.current, next);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [config.timeLimitSeconds, onFinishQuiz]);

  const handleSelectOption = (optionIndex: number) => {
    if (!currentQuestion || answersById[currentQuestion.id]) {
      return;
    }
    const isCorrect = optionIndex === currentQuestion.correctIndex;
    const record: AnswerRecord = {
      questionId: currentQuestion.id,
      chapterId: currentQuestion.chapterId,
      selectedIndex: optionIndex,
      isCorrect,
      answeredAt: Date.now(),
    };
    setAnswersById((prev) => ({
      ...prev,
      [currentQuestion.id]: record,
    }));
  };

  const handleSubmitQuiz = () => {
    if (finishedRef.current) {
      return;
    }
    finishedRef.current = true;
    onFinishQuiz(answersById, elapsedSeconds);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (!currentQuestion) {
        return;
      }
      const key = e.key;
      if (key >= '1' && key <= '4') {
        handleSelectOption(Number(key) - 1);
      } else if (key === 'ArrowRight') {
        setCurrentIndex((prev) => Math.min(total - 1, prev + 1));
      } else if (key === 'ArrowLeft') {
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!currentQuestion) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center dark:border-[#1E293B] dark:bg-[#131C2E]">
        <p className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9]">
          No questions available for this quiz configuration.
        </p>
        <button
          type="button"
          onClick={onExitQuiz}
          className="mt-4 min-h-[44px] rounded-lg bg-[#0D9488] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F766E] dark:bg-[#14B8A6] dark:text-[#0B1120]"
        >
          Back to Chapters
        </button>
      </div>
    );
  }

  const currentAnswer = answersById[currentQuestion.id];
  const isBookmarked = bookmarkIds.includes(currentQuestion.id);
  const chapter = chapterById[currentQuestion.chapterId];
  const remainingSeconds =
    config.timeLimitSeconds !== null
      ? Math.max(0, config.timeLimitSeconds - elapsedSeconds)
      : null;
  const progressPercent = Math.round(((currentIndex + 1) / total) * 100);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-2.5 overflow-hidden md:block md:space-y-5 md:overflow-visible">
      {/* Top Quiz Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 md:gap-3 md:px-4 md:py-3 dark:border-[#1E293B] dark:bg-[#131C2E]">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 md:gap-3">
          <button
            type="button"
            onClick={onExitQuiz}
            aria-label="Exit quiz and return"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:border-[#CBD5E1] hover:text-[#0F172A] md:min-h-[44px] md:min-w-[44px] dark:border-[#334155] dark:text-[#CBD5E1] dark:hover:text-[#F1F5F9]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[#0F172A] sm:text-base dark:text-[#F1F5F9]">
              {config.title}
            </h1>
            <p className="font-mono-num truncate text-[11px] text-[#64748B] sm:text-xs dark:text-[#94A3B8]">
              {config.negativeMarking ? '-0.25 negative marking' : 'Practice mode'} ·{' '}
              {correctCount} right · {wrongCount} wrong
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 md:gap-4">
          <div
            className={`font-mono-num inline-flex items-center gap-1 text-xs font-semibold sm:gap-1.5 sm:text-sm ${
              remainingSeconds !== null && remainingSeconds <= 60
                ? 'text-[#DC2626] dark:text-[#F87171]'
                : 'text-[#0F172A] dark:text-[#F1F5F9]'
            }`}
          >
            <Clock className="h-3.5 w-3.5 text-[#64748B] sm:h-4 sm:w-4 dark:text-[#94A3B8]" aria-hidden="true" />
            <span>
              {remainingSeconds !== null
                ? formatDuration(remainingSeconds)
                : formatDuration(elapsedSeconds)}
            </span>
          </div>

          <div className="font-mono-num text-xs font-semibold text-[#0D9488] sm:text-sm dark:text-[#14B8A6]">
            {currentIndex + 1} / {total}
          </div>
        </div>
      </div>

      {/* Progress Track */}
      <div
        className="h-1.5 w-full shrink-0 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[#0D9488] transition-all duration-200 dark:bg-[#14B8A6]"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Question Card */}
      <article className="flex flex-1 flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] md:block md:overflow-visible md:p-7 dark:border-[#1E293B] dark:bg-[#131C2E]">
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:overflow-visible md:p-0">
          <div className="flex items-start justify-between gap-3">
            <div className="text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              <span className="font-mono-num font-semibold text-[#0D9488] dark:text-[#14B8A6]">
                Q{currentQuestion.number}
              </span>
              {chapter && <span> · {chapter.title}</span>}
              {currentQuestion.source && <span> · {currentQuestion.source}</span>}
            </div>

            <button
              type="button"
              onClick={() => onToggleBookmark(currentQuestion.id)}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this question'}
              className={`inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] md:min-h-[44px] md:min-w-[44px] ${
                isBookmarked
                  ? 'border-[#D97706] bg-[#FFFBEB] text-[#D97706] dark:border-[#FBBF24] dark:bg-[#451A03]/40 dark:text-[#FBBF24]'
                  : 'border-[#E2E8F0] text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A] dark:border-[#334155] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          <h2 className="mt-2.5 text-base leading-relaxed font-semibold text-[#0F172A] md:mt-3 md:text-xl dark:text-[#F1F5F9]">
            {currentQuestion.question}
          </h2>

          {/* 4 Answer Options */}
          <div className="mt-4 space-y-2 md:mt-5 md:space-y-2.5" role="group" aria-label="Answer options">
            {currentQuestion.options.map((optionText, idx) => {
              const isSelected = currentAnswer?.selectedIndex === idx;
              const isCorrectOption = idx === currentQuestion.correctIndex;
              const isLocked = Boolean(currentAnswer);

              let containerClasses =
                'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-[#0D9488] hover:bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#0B1120]/60 dark:text-[#F1F5F9] dark:hover:border-[#14B8A6] dark:hover:bg-[#1B263B]';
              let labelClasses =
                'border-[#CBD5E1] bg-[#F1F5F9] text-[#475569] dark:border-[#334155] dark:bg-[#1B263B] dark:text-[#CBD5E1]';

              if (isLocked) {
                if (isCorrectOption) {
                  containerClasses =
                    'border-[#16A34A] bg-[#ECFDF5] text-[#065F46] dark:border-[#22C55E] dark:bg-[#052E16]/50 dark:text-[#DCFCE7]';
                  labelClasses =
                    'border-[#16A34A] bg-[#16A34A] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#052E16]';
                } else if (isSelected) {
                  containerClasses =
                    'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] dark:border-[#F87171] dark:bg-[#450A0A]/50 dark:text-[#FEE2E2]';
                  labelClasses =
                    'border-[#DC2626] bg-[#DC2626] text-white dark:border-[#F87171] dark:bg-[#F87171] dark:text-[#450A0A]';
                } else {
                  containerClasses =
                    'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] opacity-75 dark:border-[#1E293B] dark:bg-[#0B1120]/40 dark:text-[#94A3B8]';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-opt-${idx}`}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:cursor-default md:min-h-[52px] md:px-4 md:py-3 ${containerClasses}`}
                >
                  <div className="flex items-center gap-3 md:gap-3.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-sm font-bold ${labelClasses}`}
                    >
                      {OPTION_LABELS_BN[idx]}
                    </span>
                    <span className="text-sm leading-snug font-medium md:text-base">{optionText}</span>
                  </div>

                  {isLocked && isCorrectOption && (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-[#16A34A] dark:text-[#22C55E]"
                      aria-hidden="true"
                    />
                  )}
                  {isLocked && isSelected && !isCorrectOption && (
                    <XCircle
                      className="h-5 w-5 shrink-0 text-[#DC2626] dark:text-[#F87171]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Explanation Panel */}
          {currentAnswer && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-4 rounded-xl border p-3.5 sm:p-5 md:mt-5 ${
                currentAnswer.isCorrect
                  ? 'border-[#86EFAC] bg-[#ECFDF5] dark:border-[#166534] dark:bg-[#052E16]/40'
                  : 'border-[#FCA5A5] bg-[#FEF2F2] dark:border-[#991B1B] dark:bg-[#450A0A]/40'
              }`}
            >
              <div className="flex items-center gap-2">
                {currentAnswer.isCorrect ? (
                  <>
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-[#16A34A] dark:text-[#22C55E]"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-bold text-[#166534] dark:text-[#86EFAC]">
                      সঠিক উত্তর!
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle
                      className="h-5 w-5 shrink-0 text-[#DC2626] dark:text-[#F87171]"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                      ভুল উত্তর — সঠিক উত্তর: ({OPTION_LABELS_BN[currentQuestion.correctIndex]}){' '}
                      {currentQuestion.options[currentQuestion.correctIndex]}
                    </span>
                  </>
                )}
              </div>

              <div className="mt-2 flex items-start gap-2 border-t border-black/10 pt-2 md:mt-2.5 md:pt-2.5 dark:border-white/10">
                <Lightbulb
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]"
                  aria-hidden="true"
                />
                <p className="text-sm leading-relaxed text-[#0F172A] md:text-base dark:text-[#F1F5F9]">
                  <span className="font-semibold">ব্যাখ্যা: </span>
                  {currentQuestion.explanation}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Controls */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] md:mt-6 md:px-0 md:pt-4 md:pb-0 dark:border-[#1E293B] dark:bg-[#131C2E]">
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentIndex === 0}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-45 sm:gap-1.5 sm:px-4 sm:text-sm dark:border-[#334155] dark:bg-[#1B263B] dark:text-[#F1F5F9]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {currentIndex < total - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.min(total - 1, prev + 1))}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] sm:gap-1.5 sm:px-4 sm:text-sm dark:bg-[#F1F5F9] dark:text-[#0B1120] dark:hover:bg-[#CBD5E1]"
              >
                <span>{currentAnswer ? 'Next' : 'Skip'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleSubmitQuiz}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] sm:gap-1.5 sm:px-4 sm:text-sm dark:bg-[#14B8A6] dark:text-[#0B1120] dark:hover:bg-[#2DD4BF]"
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              <span>Finish</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
