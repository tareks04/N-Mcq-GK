import { useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import type { ReadinessEvaluation } from '../types/quiz';

interface ReadinessCardProps {
  title: string;
  subtitle: string;
  payload: {
    sessionSummary?: Record<string, unknown>;
    overallSummary?: Record<string, unknown>;
  };
}

const PRIORITY_LABELS: Record<string, { label: string; guidance: string }> = {
  comprehensive_mock: {
    label: 'Timed Full-Syllabus Mocks',
    guidance: 'Broad accuracy is holding steady; build exam stamina with mixed 50–100 MCQ timed sets.',
  },
  focused_weak_chapters: {
    label: 'Drill Weak & Unseen Chapters',
    guidance: 'Target chapters with lower accuracy or zero coverage before taking mixed exams.',
  },
  mistake_remediation: {
    label: 'Clear Mistake Bank First',
    guidance: 'Re-test unresolved wrong answers with instant explanations to stop repeating errors.',
  },
  timed_speed_drills: {
    label: 'Pacing Drills Under -0.25 Pressure',
    guidance: 'Improve decision speed and skip discipline during timed negative-marking quizzes.',
  },
};

export function ReadinessCard({ title, subtitle, payload }: ReadinessCardProps) {
  // GitHub Pages is static hosting; the Gemini API endpoint lives in server.ts and needs a backend.
  const isStaticProjectSite = import.meta.env.BASE_URL !== '/';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ReadinessEvaluation | null>(null);

  const runEvaluation = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/evaluate-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as ReadinessEvaluation & { error?: string };
      if (!response.ok) {
        setError(data.error || `Evaluation request failed (HTTP ${response.status}).`);
        return;
      }
      setEvaluation(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Network error while requesting calibrated readiness evaluation.',
      );
    } finally {
      setLoading(false);
    }
  };

  const priorityMeta = evaluation
    ? PRIORITY_LABELS[evaluation.studyPriority] ?? {
        label: evaluation.studyPriority.replace(/_/g, ' '),
        guidance: 'Follow targeted review based on your current chapter breakdown.',
      }
    : null;

  const roundedTier = evaluation ? Math.round(evaluation.rubricScore) : 0;
  const tierText =
    evaluation?.rubricLegend?.[String(roundedTier)] ??
    evaluation?.rubricLegend?.['0'] ??
    '';

  return (
    <section
      aria-label={title}
      className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#1E293B] dark:bg-[#131C2E]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#0D9488] dark:text-[#14B8A6]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {title}
            </h2>
          </div>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={runEvaluation}
          disabled={loading || isStaticProjectSite}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#0D9488] hover:text-[#0D9488] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-[#334155] dark:bg-[#1B263B] dark:text-[#F1F5F9] dark:hover:border-[#14B8A6] dark:hover:text-[#14B8A6]"
        >
          {isStaticProjectSite ? (
            <span>Server Required</span>
          ) : loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Evaluating...</span>
            </>
          ) : evaluation ? (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Re-evaluate Readiness</span>
            </>
          ) : (
            <span>Evaluate Readiness</span>
          )}
        </button>
      </div>


      {isStaticProjectSite && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-sm text-[#475569] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#CBD5E1]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">AI readiness scoring needs a backend</p>
            <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">
              GitHub Pages can host the quiz, practice exams, bookmarks, and local progress, but it cannot run the Gemini API server. This assessment will be available when a backend service is connected.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Readiness Evaluation Unavailable</p>
            <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">{error}</p>
          </div>
        </div>
      )}

      {evaluation && !error && (
        <div className="mt-4 grid grid-cols-1 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-[#1E293B] dark:border-[#1E293B] dark:bg-[#0B1120]">
          <div className="p-4">
            <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Exam Readiness Probability
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-num text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {Math.round(evaluation.readyProbability * 100)}%
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A] dark:text-[#22C55E]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Confidence {Math.round(evaluation.readyConfidence * 100)}%
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
              Calibrated probability of clearing competitive cutoffs based on accuracy and coverage.
            </p>
          </div>

          <div className="p-4">
            <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Recommended Next Action
            </div>
            <div className="mt-1 text-sm font-semibold text-[#0D9488] dark:text-[#14B8A6]">
              {priorityMeta?.label}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              {priorityMeta?.guidance}
            </p>
          </div>

          <div className="p-4">
            <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Mastery Rubric Index
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-num text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {evaluation.rubricScore.toFixed(2)} / 4.00
              </span>
              <span className="font-mono-num text-xs text-[#64748B] dark:text-[#94A3B8]">
                ({Math.round(evaluation.rubricNormalized * 100)}%)
              </span>
            </div>
            {tierText && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                {tierText}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
