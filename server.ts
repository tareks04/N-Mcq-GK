import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const MASTERY_CRITERIA = [
  'Early foundational review needed: accuracy is low or coverage is minimal across chapters.',
  'Developing familiarity: recognizes core updates but shows notable gaps or negative-marking losses.',
  'Solid preparation: consistent accuracy across attempted chapters with targeted weak areas left.',
  'Strong competitive command: high accuracy and steady pacing across broad syllabus coverage.',
  'Exam-ready mastery: sustained high accuracy, disciplined speed, and minimal unresolved mistakes.',
];

interface EvaluationRequestBody {
  sessionSummary?: {
    title?: string;
    mode?: string;
    totalQuestions?: number;
    correctCount?: number;
    wrongCount?: number;
    skippedCount?: number;
    netScore?: number;
    accuracyPercent?: number;
    negativeMarking?: boolean;
    durationSeconds?: number;
    weakChapterTitles?: string[];
  };
  overallSummary?: {
    totalAttempts?: number;
    uniqueAnswered?: number;
    totalBankQuestions?: number;
    overallAccuracyPercent?: number;
    unresolvedMistakesCount?: number;
    chaptersAttempted?: number;
    totalChapters?: number;
    weakestChapters?: Array<{ title: string; accuracyPercent: number; attempted: number }>;
  };
}

function createDecisionsClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/evaluate-session', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server. Add it in Secrets to run calibrated readiness evaluation.',
      });
      return;
    }

    const body = req.body as EvaluationRequestBody | undefined;
    if (!body || (!body.sessionSummary && !body.overallSummary)) {
      res.status(400).json({
        error: 'Request must include sessionSummary or overallSummary performance metrics.',
      });
      return;
    }

    const sanitizedPayload = {
      session: body.sessionSummary ?? null,
      overall_progress: body.overallSummary ?? null,
    };

    try {
      const decisionsAi = createDecisionsClient(apiKey);
      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-1',
        input: [
          {
            type: 'text',
            text: `Medical & admission General Knowledge exam preparation telemetry (835-question syllabus across 18 chapters, -0.25 negative marking scale):\n${JSON.stringify(sanitizedPayload)}`,
          },
        ],
        questions: {
          ready_for_exam: {
            type: 'noul',
            instructions:
              'Based on the student accuracy, net score after negative marking, syllabus coverage, and unresolved mistake backlog, is this student ready for a competitive medical admission General Knowledge exam?',
            criteria: {
              true_description:
                'Strong accuracy (>=75%), solid syllabus coverage across multiple chapters, and low unresolved mistake backlog.',
              false_description:
                'Low accuracy, small question sample, heavy negative-marking deductions, or substantial weak chapters remaining.',
            },
          },
          study_priority: {
            type: 'choice',
            instructions:
              'Given the student accuracy, pacing, syllabus coverage, and unresolved mistakes, what is the highest-leverage next study action?',
            criteria: {
              comprehensive_mock:
                'Accuracy and chapter coverage are already solid; prioritize full-syllabus timed mixed mock exams.',
              focused_weak_chapters:
                'Specific chapters show significantly lower accuracy or remain unattempted; drill those weak chapters next.',
              mistake_remediation:
                'A meaningful backlog of incorrect answers exists; clear and re-test unresolved mistakes first.',
              timed_speed_drills:
                'Accuracy is strong when untimed or on short sets, but skipped count or pacing suggests speed training under -0.25 pressure.',
            },
          },
          mastery_rubric: {
            type: 'score',
            instructions:
              'Rate the student overall General Knowledge exam readiness on this five-level mastery rubric.',
            criteria: MASTERY_CRITERIA,
          },
        },
      });

      const answers = result.answers;
      if (!answers) {
        res.status(502).json({
          error: 'Readiness evaluation returned no answers from gemini-decision-1.',
          promptFeedback: result.prompt_feedback ?? null,
        });
        return;
      }

      const readyAns = answers.ready_for_exam;
      const priorityAns = answers.study_priority;
      const rubricAns = answers.mastery_rubric;

      if (
        readyAns?.type !== 'noul' ||
        priorityAns?.type !== 'choice' ||
        rubricAns?.type !== 'score'
      ) {
        res.status(502).json({
          error: 'Unexpected response shape received from readiness evaluation model.',
        });
        return;
      }

      res.json({
        readyProbability: readyAns.noul,
        readyConfidence: readyAns.confidence,
        studyPriority: priorityAns.choice,
        priorityConfidence: priorityAns.confidence,
        priorityProbabilities: priorityAns.probabilities,
        rubricScore: rubricAns.score,
        rubricNormalized: rubricAns.score / (MASTERY_CRITERIA.length - 1),
        rubricConfidence: rubricAns.confidence,
        rubricLegend: rubricAns.legend,
        rubricProbabilities: rubricAns.probabilities,
        evaluatedAt: Date.now(),
      });
    } catch (err: unknown) {
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 502;
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to evaluate exam readiness via Gemini Decisions API.';
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: message,
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production bundle not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
