import type { Chapter, McqQuestion } from '../types/quiz';
import { CHAPTERS_PART_1 } from './chapters_part1';
import { CHAPTERS_PART_2 } from './chapters_part2';
import { CHAPTERS_PART_3 } from './chapters_part3';

export const CHAPTERS: Chapter[] = [
  ...CHAPTERS_PART_1,
  ...CHAPTERS_PART_2,
  ...CHAPTERS_PART_3,
];

export const ALL_QUESTIONS: McqQuestion[] = CHAPTERS.flatMap((chapter) => chapter.questions);

export const TOTAL_QUESTION_COUNT = ALL_QUESTIONS.length;

export const CHAPTER_BY_ID: Record<number, Chapter> = Object.fromEntries(
  CHAPTERS.map((chapter) => [chapter.id, chapter])
);

export const QUESTION_BY_ID: Record<string, McqQuestion> = Object.fromEntries(
  ALL_QUESTIONS.map((question) => [question.id, question])
);
