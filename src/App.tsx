import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_QUESTIONS,
  CHAPTERS,
  CHAPTER_BY_ID,
  QUESTION_BY_ID,
} from './data/index';
import type {
  AnswerRecord,
  Chapter,
  McqQuestion,
  QuizAttempt,
  QuizConfig,
  StudyProgress,
  StudyReminderSettings,
} from './types/quiz';
import {
  applyAttemptToProgress,
  computeChapterMastery,
  computeDailyStreakSummary,
  computeOverallMetrics,
  generateMockExamQuestions,
  isInAppReminderDue,
  scoreQuizSession,
  shouldTriggerStudyReminder,
  toLocalDateKey,
  toggleBookmarkInProgress,
} from './utils/quizEngine';
import {
  clearProgress,
  loadProgress,
  loadReminderSettings,
  loadTheme,
  saveProgress,
  saveReminderSettings,
  saveTheme,
  type ThemeMode,
} from './utils/storage';
import {
  dispatchBrowserStudyNotification,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  type BrowserNotificationPermissionState,
} from './utils/studyReminder';
import { Header, type AppView } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ChaptersHub } from './components/ChaptersHub';
import { QuizRunner } from './components/QuizRunner';
import { QuizResults } from './components/QuizResults';
import { MockExamBuilder } from './components/MockExamBuilder';
import { ScoreTracker } from './components/ScoreTracker';
import { ChapterBrowser } from './components/ChapterBrowser';
import { MistakesBookmarks } from './components/MistakesBookmarks';

function getInitialQuizFromUrl(): QuizConfig | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1' && CHAPTERS.length > 0) {
    const ch1 = CHAPTERS[0];
    return {
      mode: 'chapter',
      title: `অধ্যায় ${ch1.numberLabel}: ${ch1.title}`,
      chapterIds: [ch1.id],
      questionIds: ch1.questions.map((q) => q.id),
      negativeMarking: true,
      timeLimitSeconds: null,
    };
  }
  return null;
}

export default function App() {
  const initialAutoConfig = useMemo(() => getInitialQuizFromUrl(), []);

  const [view, setView] = useState<AppView>(initialAutoConfig ? 'quiz' : 'chapters');
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());
  const [reminderSettings, setReminderSettings] = useState<StudyReminderSettings>(() =>
    loadReminderSettings(),
  );
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermissionState>(() => getBrowserNotificationPermission());
  const [testReminderVisible, setTestReminderVisible] = useState(false);
  const [clockTick, setClockTick] = useState(() => Date.now());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [negativeMarking, setNegativeMarking] = useState<boolean>(true);

  const [activeQuizConfig, setActiveQuizConfig] = useState<QuizConfig | null>(
    initialAutoConfig,
  );
  const [sessionKey, setSessionKey] = useState(1);
  const [lastAttempt, setLastAttempt] = useState<QuizAttempt | null>(null);
  const [lastAttemptQuestions, setLastAttemptQuestions] = useState<McqQuestion[]>([]);

  const [browseChapterId, setBrowseChapterId] = useState<number | 'all'>('all');
  const [browseQuery, setBrowseQuery] = useState('');
  const mainRef = useRef<HTMLElement>(null);

  const scrollToTop = useCallback(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const updateProgress = useCallback(
    (updater: (prev: StudyProgress) => StudyProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        return next;
      });
    },
    [],
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      saveTheme(next);
      return next;
    });
  }, []);

  const chapterMastery = useMemo(
    () => computeChapterMastery(CHAPTERS, progress),
    [progress],
  );

  const overallMetrics = useMemo(
    () => computeOverallMetrics(CHAPTERS, progress),
    [progress],
  );

  const dailyStreak = useMemo(
    () => computeDailyStreakSummary(progress, reminderSettings.dailyGoal, clockTick),
    [progress, reminderSettings.dailyGoal, clockTick],
  );

  const reminderDueNow = useMemo(
    () => isInAppReminderDue(reminderSettings, dailyStreak, clockTick),
    [reminderSettings, dailyStreak, clockTick],
  );

  const updateReminderSettings = useCallback(
    (updater: (prev: StudyReminderSettings) => StudyReminderSettings) => {
      setReminderSettings((prev) => {
        const next = updater(prev);
        saveReminderSettings(next);
        return next;
      });
    },
    [],
  );

  const shouldDispatchReminder = useMemo(
    () => shouldTriggerStudyReminder(reminderSettings, dailyStreak, clockTick),
    [reminderSettings, dailyStreak, clockTick],
  );

  useEffect(() => {
    const syncClock = () => setClockTick(Date.now());
    const timer = window.setInterval(syncClock, 30000);
    window.addEventListener('focus', syncClock);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncClock);
    };
  }, []);

  useEffect(() => {
    if (!shouldDispatchReminder) {
      return;
    }
    const todayKey = toLocalDateKey(clockTick);
    dispatchBrowserStudyNotification(dailyStreak);
    updateReminderSettings((prev) =>
      prev.lastNotifiedDate === todayKey ? prev : { ...prev, lastNotifiedDate: todayKey },
    );
  }, [shouldDispatchReminder, clockTick, dailyStreak, updateReminderSettings]);

  const mistakeQuestions = useMemo(
    () =>
      progress.mistakeIds
        .map((id) => QUESTION_BY_ID[id])
        .filter((q): q is McqQuestion => Boolean(q)),
    [progress.mistakeIds],
  );

  const bookmarkQuestions = useMemo(
    () =>
      progress.bookmarkIds
        .map((id) => QUESTION_BY_ID[id])
        .filter((q): q is McqQuestion => Boolean(q)),
    [progress.bookmarkIds],
  );

  const activeQuizQuestions = useMemo(() => {
    if (!activeQuizConfig) {
      return [];
    }
    return activeQuizConfig.questionIds
      .map((id) => QUESTION_BY_ID[id])
      .filter((q): q is McqQuestion => Boolean(q));
  }, [activeQuizConfig]);

  const startQuiz = useCallback(
    (config: QuizConfig) => {
      setActiveQuizConfig(config);
      setSessionKey((prev) => prev + 1);
      setView('quiz');
      scrollToTop();
    },
    [scrollToTop],
  );

  const handleStartChapterQuiz = useCallback(
    (chapter: Chapter) => {
      startQuiz({
        mode: 'chapter',
        title: `অধ্যায় ${chapter.numberLabel}: ${chapter.title}`,
        chapterIds: [chapter.id],
        questionIds: chapter.questions.map((q) => q.id),
        negativeMarking,
        timeLimitSeconds: null,
      });
    },
    [negativeMarking, startQuiz],
  );

  const handleQuickStartMock = useCallback(() => {
    const sampled = generateMockExamQuestions(
      CHAPTERS,
      CHAPTERS.map((c) => c.id),
      50,
    );
    startQuiz({
      mode: 'mock',
      title: `Full Syllabus Mock (${sampled.length} MCQs)`,
      chapterIds: CHAPTERS.map((c) => c.id),
      questionIds: sampled.map((q) => q.id),
      negativeMarking,
      timeLimitSeconds: 1800,
    });
  }, [negativeMarking, startQuiz]);

  const handlePracticeWeakestChapters = useCallback(
    (chapterIds: number[]) => {
      const sampled = generateMockExamQuestions(CHAPTERS, chapterIds, 30);
      startQuiz({
        mode: 'mock',
        title: `Weak Chapters Drill (${sampled.length} MCQs)`,
        chapterIds,
        questionIds: sampled.map((q) => q.id),
        negativeMarking,
        timeLimitSeconds: null,
      });
    },
    [negativeMarking, startQuiz],
  );

  const handleStartMistakesQuiz = useCallback(
    (questionIds: string[]) => {
      const chapterIds = Array.from(
        new Set(
          questionIds
            .map((id) => QUESTION_BY_ID[id]?.chapterId)
            .filter((cid): cid is number => typeof cid === 'number'),
        ),
      );
      startQuiz({
        mode: 'mistakes',
        title: `Mistake Remediation (${questionIds.length} MCQs)`,
        chapterIds,
        questionIds,
        negativeMarking: false,
        timeLimitSeconds: null,
      });
    },
    [startQuiz],
  );

  const handleStartBookmarksQuiz = useCallback(
    (questionIds: string[]) => {
      const chapterIds = Array.from(
        new Set(
          questionIds
            .map((id) => QUESTION_BY_ID[id]?.chapterId)
            .filter((cid): cid is number => typeof cid === 'number'),
        ),
      );
      startQuiz({
        mode: 'bookmarks',
        title: `Bookmarked Drill (${questionIds.length} MCQs)`,
        chapterIds,
        questionIds,
        negativeMarking,
        timeLimitSeconds: null,
      });
    },
    [negativeMarking, startQuiz],
  );

  const handleFinishQuiz = useCallback(
    (answersByQuestionId: Record<string, AnswerRecord>, durationSeconds: number) => {
      if (!activeQuizConfig) {
        return;
      }
      const attempt = scoreQuizSession({
        attemptId: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        config: activeQuizConfig,
        questions: activeQuizQuestions,
        answersByQuestionId,
        durationSeconds,
      });

      updateProgress((prev) => applyAttemptToProgress(prev, attempt));
      setLastAttempt(attempt);
      setLastAttemptQuestions(activeQuizQuestions);
      setView('results');
      scrollToTop();
    },
    [activeQuizConfig, activeQuizQuestions, scrollToTop, updateProgress],
  );

  const handleToggleBookmark = useCallback(
    (questionId: string) => {
      updateProgress((prev) => toggleBookmarkInProgress(prev, questionId));
    },
    [updateProgress],
  );

  const handleResetProgress = useCallback(() => {
    setProgress(clearProgress());
  }, []);

  const handleToggleReminder = useCallback(async () => {
    if (reminderSettings.enabled) {
      setTestReminderVisible(false);
      updateReminderSettings((prev) => ({ ...prev, enabled: false }));
      return;
    }
    const perm = await requestBrowserNotificationPermission();
    setNotificationPermission(perm);
    updateReminderSettings((prev) => ({
      ...prev,
      enabled: true,
      lastDismissedDate: null,
    }));
  }, [reminderSettings.enabled, updateReminderSettings]);

  const handleChangeReminderTime = useCallback(
    (timeOfDay: string) => {
      updateReminderSettings((prev) => ({
        ...prev,
        timeOfDay,
        lastNotifiedDate: null,
        lastDismissedDate: null,
      }));
    },
    [updateReminderSettings],
  );

  const handleChangeDailyGoal = useCallback(
    (dailyGoal: number) => {
      updateReminderSettings((prev) => ({
        ...prev,
        dailyGoal,
      }));
    },
    [updateReminderSettings],
  );

  const handleTestReminder = useCallback(async () => {
    let perm = getBrowserNotificationPermission();
    if (perm === 'default') {
      perm = await requestBrowserNotificationPermission();
    }
    setNotificationPermission(perm);
    dispatchBrowserStudyNotification(dailyStreak);
    setTestReminderVisible(true);
  }, [dailyStreak]);

  const handleDismissReminderBanner = useCallback(() => {
    setTestReminderVisible(false);
    const todayKey = toLocalDateKey(Date.now());
    updateReminderSettings((prev) => ({
      ...prev,
      lastDismissedDate: todayKey,
    }));
  }, [updateReminderSettings]);

  const navigateTopLevel = useCallback(
    (nextView: Exclude<AppView, 'quiz' | 'results'>) => {
      if (nextView === 'browse') {
        setBrowseChapterId('all');
        setBrowseQuery('');
      }
      setView(nextView);
      scrollToTop();
    },
    [scrollToTop],
  );

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F8FAFC] text-[#0F172A] md:block md:h-auto md:min-h-screen md:overflow-visible dark:bg-[#0B1120] dark:text-[#F1F5F9]">
      <Header
        activeView={view}
        onNavigate={navigateTopLevel}
        onQuickStartMock={handleQuickStartMock}
        mistakesCount={progress.mistakeIds.length}
      />

      <main
        ref={mainRef}
        className={`w-full flex-1 overscroll-y-contain md:mx-auto md:block md:max-w-6xl md:overflow-visible md:px-6 md:py-8 ${
          view === 'quiz'
            ? 'flex flex-col overflow-hidden px-3 py-2'
            : 'overflow-y-auto px-3 py-3.5'
        }`}
      >
        {view === 'chapters' && (
          <ChaptersHub
            chapters={CHAPTERS}
            chapterMastery={chapterMastery}
            metrics={overallMetrics}
            dailyStreak={dailyStreak}
            reminderSettings={reminderSettings}
            notificationPermission={notificationPermission}
            showReminderBanner={reminderDueNow || testReminderVisible}
            onToggleReminder={handleToggleReminder}
            onChangeReminderTime={handleChangeReminderTime}
            onChangeDailyGoal={handleChangeDailyGoal}
            onTestReminder={handleTestReminder}
            onDismissReminderBanner={handleDismissReminderBanner}
            onQuickStartPractice={handleQuickStartMock}
            negativeMarking={negativeMarking}
            onToggleNegativeMarking={() => setNegativeMarking((prev) => !prev)}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onStartChapterQuiz={handleStartChapterQuiz}
            onBrowseChapter={(chapterId) => {
              setBrowseChapterId(chapterId);
              setBrowseQuery('');
              setView('browse');
              scrollToTop();
            }}
            onOpenMistakes={() => {
              setView('mistakes');
              scrollToTop();
            }}
            onOpenGlobalSearch={(query) => {
              setBrowseChapterId('all');
              setBrowseQuery(query);
              setView('browse');
              scrollToTop();
            }}
          />
        )}

        {view === 'quiz' && activeQuizConfig && (
          <QuizRunner
            key={sessionKey}
            config={activeQuizConfig}
            questions={activeQuizQuestions}
            chapterById={CHAPTER_BY_ID}
            bookmarkIds={progress.bookmarkIds}
            onToggleBookmark={handleToggleBookmark}
            onFinishQuiz={handleFinishQuiz}
            onExitQuiz={() => setView('chapters')}
          />
        )}

        {view === 'results' && lastAttempt && (
          <QuizResults
            attempt={lastAttempt}
            questions={lastAttemptQuestions}
            chapterById={CHAPTER_BY_ID}
            overallMetrics={overallMetrics}
            mistakeIds={progress.mistakeIds}
            mistakeStreaks={progress.mistakeStreaks}
            bookmarkIds={progress.bookmarkIds}
            onToggleBookmark={handleToggleBookmark}
            onRetryMistakes={handleStartMistakesQuiz}
            onRetakeQuiz={() => {
              if (activeQuizConfig) {
                startQuiz(activeQuizConfig);
              }
            }}
            onBackToChapters={() => setView('chapters')}
          />
        )}

        {view === 'mock-builder' && (
          <MockExamBuilder
            chapters={CHAPTERS}
            defaultNegativeMarking={negativeMarking}
            onLaunchMockExam={startQuiz}
          />
        )}

        {view === 'progress' && (
          <ScoreTracker
            chapters={CHAPTERS}
            chapterMastery={chapterMastery}
            metrics={overallMetrics}
            progress={progress}
            onStartChapterQuiz={handleStartChapterQuiz}
            onPracticeWeakestChapters={handlePracticeWeakestChapters}
            onResetProgress={handleResetProgress}
          />
        )}

        {view === 'browse' && (
          <ChapterBrowser
            chapters={CHAPTERS}
            allQuestions={ALL_QUESTIONS}
            chapterById={CHAPTER_BY_ID}
            initialChapterId={browseChapterId}
            initialQuery={browseQuery}
            bookmarkIds={progress.bookmarkIds}
            onToggleBookmark={handleToggleBookmark}
            onStartChapterQuiz={handleStartChapterQuiz}
          />
        )}

        {view === 'mistakes' && (
          <MistakesBookmarks
            mistakeQuestions={mistakeQuestions}
            mistakeStreaks={progress.mistakeStreaks}
            bookmarkQuestions={bookmarkQuestions}
            chapterById={CHAPTER_BY_ID}
            onStartMistakesQuiz={handleStartMistakesQuiz}
            onStartBookmarksQuiz={handleStartBookmarksQuiz}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
      </main>

      {view !== 'quiz' && (
        <MobileBottomNav
          activeView={view}
          mistakesCount={progress.mistakeIds.length}
          onNavigate={navigateTopLevel}
        />
      )}
    </div>
  );
}
