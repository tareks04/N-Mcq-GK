import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, ALL_QUESTIONS, TOTAL_QUESTION_COUNT } from '../data/index.ts';
import type { AnswerRecord, QuizConfig } from '../types/quiz.ts';
import {
  INITIAL_PROGRESS,
  applyAttemptToProgress,
  computeChapterMastery,
  computeOverallMetrics,
  filterQuestions,
  formatDuration,
  generateMockExamQuestions,
  removeMistakeInProgress,
  scoreQuizSession,
  toggleBookmarkInProgress,
} from './quizEngine.ts';

test('dataset integrity: all 18 chapters and 835 MCQs are valid and complete', () => {
  assert.equal(CHAPTERS.length, 18);
  assert.equal(TOTAL_QUESTION_COUNT, 835);
  assert.equal(ALL_QUESTIONS.length, 835);

  const seenIds = new Set<string>();
  CHAPTERS.forEach((chapter, idx) => {
    assert.equal(chapter.id, idx + 1, `Expected chapter id ${idx + 1}`);
    assert.ok(chapter.title.trim().length > 0, `Chapter ${chapter.id} missing title`);
    assert.ok(chapter.questions.length > 0, `Chapter ${chapter.id} has no questions`);

    chapter.questions.forEach((q, qIdx) => {
      assert.equal(q.chapterId, chapter.id, `${q.id} chapterId mismatch`);
      assert.equal(q.number, qIdx + 1, `${q.id} number sequence mismatch`);
      assert.ok(!seenIds.has(q.id), `Duplicate question ID ${q.id}`);
      seenIds.add(q.id);
      assert.ok(q.question.trim().length > 0, `${q.id} empty question text`);
      assert.equal(q.options.length, 4, `${q.id} must have 4 options`);
      for (const opt of q.options) {
        assert.ok(opt.trim().length > 0, `${q.id} has empty option`);
      }
      assert.ok(
        q.correctIndex >= 0 && q.correctIndex <= 3,
        `${q.id} invalid correctIndex ${q.correctIndex}`,
      );
      assert.ok(
        q.explanation.trim().length > 0,
        `${q.id} missing explanation`,
      );
    });
  });
});

test('scoreQuizSession calculates -0.25 negative marking, skips, and accuracy cleanly', () => {
  const sampleQuestions = CHAPTERS[0].questions.slice(0, 5);
  const config: QuizConfig = {
    mode: 'chapter',
    title: 'Chapter 1 Drill',
    chapterIds: [1],
    questionIds: sampleQuestions.map((q) => q.id),
    negativeMarking: true,
    timeLimitSeconds: null,
  };

  const answers: Record<string, AnswerRecord> = {
    [sampleQuestions[0].id]: {
      questionId: sampleQuestions[0].id,
      chapterId: 1,
      selectedIndex: sampleQuestions[0].correctIndex,
      isCorrect: true,
      answeredAt: 1000,
    },
    [sampleQuestions[1].id]: {
      questionId: sampleQuestions[1].id,
      chapterId: 1,
      selectedIndex: sampleQuestions[1].correctIndex,
      isCorrect: true,
      answeredAt: 1010,
    },
    [sampleQuestions[2].id]: {
      questionId: sampleQuestions[2].id,
      chapterId: 1,
      selectedIndex: (sampleQuestions[2].correctIndex + 1) % 4,
      isCorrect: false,
      answeredAt: 1020,
    },
    // sampleQuestions[3] and [4] intentionally skipped
  };

  const withPenalty = scoreQuizSession({
    attemptId: 'att-1',
    config,
    questions: sampleQuestions,
    answersByQuestionId: answers,
    durationSeconds: 75,
    completedAt: 2000,
  });

  assert.equal(withPenalty.totalQuestions, 5);
  assert.equal(withPenalty.correctCount, 2);
  assert.equal(withPenalty.wrongCount, 1);
  assert.equal(withPenalty.skippedCount, 2);
  assert.equal(withPenalty.netScore, 1.75);
  assert.equal(withPenalty.accuracyPercent, 66.7);

  const withoutPenalty = scoreQuizSession({
    attemptId: 'att-2',
    config: { ...config, negativeMarking: false },
    questions: sampleQuestions,
    answersByQuestionId: answers,
    durationSeconds: 75,
    completedAt: 2000,
  });

  assert.equal(withoutPenalty.netScore, 2);
});

test('applyAttemptToProgress updates stats, adds mistakes, resolves fixed mistakes, and toggles bookmarks', () => {
  const q1 = CHAPTERS[0].questions[0];
  const q2 = CHAPTERS[0].questions[1];

  const attempt1 = scoreQuizSession({
    attemptId: 'att-a',
    config: {
      mode: 'chapter',
      title: 'Test',
      chapterIds: [1],
      questionIds: [q1.id, q2.id],
      negativeMarking: true,
      timeLimitSeconds: null,
    },
    questions: [q1, q2],
    answersByQuestionId: {
      [q1.id]: {
        questionId: q1.id,
        chapterId: 1,
        selectedIndex: (q1.correctIndex + 1) % 4,
        isCorrect: false,
        answeredAt: 100,
      },
      [q2.id]: {
        questionId: q2.id,
        chapterId: 1,
        selectedIndex: q2.correctIndex,
        isCorrect: true,
        answeredAt: 110,
      },
    },
    durationSeconds: 30,
    completedAt: 120,
  });

  let progress = applyAttemptToProgress(INITIAL_PROGRESS, attempt1);
  assert.deepEqual(progress.mistakeIds, [q1.id]);
  assert.equal(progress.questionStats[q1.id].wrong, 1);
  assert.equal(progress.questionStats[q2.id].correct, 1);

  progress = toggleBookmarkInProgress(progress, q2.id);
  assert.deepEqual(progress.bookmarkIds, [q2.id]);
  progress = toggleBookmarkInProgress(progress, q2.id);
  assert.deepEqual(progress.bookmarkIds, []);

  // Now answer q1 correctly -> should remove from mistakeIds
  const attempt2 = scoreQuizSession({
    attemptId: 'att-b',
    config: {
      mode: 'mistakes',
      title: 'Mistakes Drill',
      chapterIds: [1],
      questionIds: [q1.id],
      negativeMarking: false,
      timeLimitSeconds: null,
    },
    questions: [q1],
    answersByQuestionId: {
      [q1.id]: {
        questionId: q1.id,
        chapterId: 1,
        selectedIndex: q1.correctIndex,
        isCorrect: true,
        answeredAt: 200,
      },
    },
    durationSeconds: 12,
    completedAt: 220,
  });

  progress = applyAttemptToProgress(progress, attempt2);
  assert.deepEqual(progress.mistakeIds, []);
  assert.equal(progress.questionStats[q1.id].attempts, 2);
  assert.equal(progress.questionStats[q1.id].lastCorrect, true);

  // Explicit mistake removal no-ops when missing
  const unchanged = removeMistakeInProgress(progress, q1.id);
  assert.deepEqual(unchanged.mistakeIds, []);
});

test('generateMockExamQuestions samples uniquely across selected chapters and respects cap', () => {
  const sampled = generateMockExamQuestions(CHAPTERS, [1, 2, 3], 30, 42);
  assert.equal(sampled.length, 30);

  const uniqueIds = new Set(sampled.map((q) => q.id));
  assert.equal(uniqueIds.size, 30);
  assert.ok(sampled.every((q) => [1, 2, 3].includes(q.chapterId)));

  // Balanced round-robin should include items from all 3 chapters
  const chapterPresence = new Set(sampled.map((q) => q.chapterId));
  assert.equal(chapterPresence.size, 3);

  // Exceeding pool size caps cleanly at available questions
  const ch3Only = generateMockExamQuestions(CHAPTERS, [3], 100, 7);
  assert.equal(ch3Only.length, CHAPTERS[2].questions.length);
});

test('mastery summary, Bengali search filter, and duration formatting work cleanly', () => {
  const q1 = CHAPTERS[0].questions[0];
  const attempt = scoreQuizSession({
    attemptId: 'att-m',
    config: {
      mode: 'chapter',
      title: 'Ch 1',
      chapterIds: [1],
      questionIds: [q1.id],
      negativeMarking: true,
      timeLimitSeconds: null,
    },
    questions: [q1],
    answersByQuestionId: {
      [q1.id]: {
        questionId: q1.id,
        chapterId: 1,
        selectedIndex: q1.correctIndex,
        isCorrect: true,
        answeredAt: 300,
      },
    },
    durationSeconds: 20,
    completedAt: 310,
  });

  const progress = applyAttemptToProgress(INITIAL_PROGRESS, attempt);
  const mastery = computeChapterMastery(CHAPTERS, progress);
  assert.equal(mastery[0].attemptedQuestions, 1);
  assert.equal(mastery[0].accuracyPercent, 100);

  const overall = computeOverallMetrics(CHAPTERS, progress);
  assert.equal(overall.totalBankQuestions, 835);
  assert.equal(overall.uniqueAnswered, 1);
  assert.equal(overall.overallAccuracyPercent, 100);

  const bangladeshMatches = filterQuestions(ALL_QUESTIONS, 'বাংলাদেশ', 1);
  assert.ok(bangladeshMatches.length > 0);
  assert.ok(bangladeshMatches.every((q) => q.chapterId === 1));

  assert.equal(formatDuration(65), '01:05');
  assert.equal(formatDuration(3665), '1:01:05');
});
