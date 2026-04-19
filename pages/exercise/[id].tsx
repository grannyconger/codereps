import { useRef, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '../../lib/auth-context';
import { useTheme } from '../../lib/theme-context';
import { runChecks } from '../../lib/checks';
import { saveAttempt, getAttempts, getProgress } from '../../lib/storage';
import FeedbackScreen from '../../components/FeedbackScreen';
import exercisesData from '../../data/exercises.json';
import type { Exercise, ExerciseVariant, ClaudeEvalResponse, Attempt, CheckRule } from '../../lib/types';

// Load Blockly client-side only (requires DOM)
const BlocklyWorkspace = dynamic(
  () => import('../../components/BlocklyWorkspace'),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full rounded-xl border border-gray-200 bg-gray-50">
        <p className="text-gray-400 text-sm">Loading workspace…</p>
      </div>
    ),
  }
);

const exercises = exercisesData as Exercise[];

/**
 * Pick the exercise variant for a given student UID.
 * The same student always gets the same version (deterministic hash).
 */
function resolveVariant(
  exercise: Exercise,
  uid: string,
): { directions: string; starterXml: string; checks: CheckRule[]; rubric: string; version: string | null } {
  if (!exercise.variants || exercise.variants.length === 0) {
    return {
      directions: exercise.directions,
      starterXml: exercise.starterXml,
      checks: exercise.checks,
      rubric: exercise.rubric,
      version: null,
    };
  }
  const hash = uid.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const variant: ExerciseVariant = exercise.variants[hash % exercise.variants.length];
  return {
    directions: variant.directions,
    starterXml: variant.starterXml,
    checks: variant.checks,
    rubric: variant.rubric,
    version: variant.version,
  };
}

// ── Audio helpers ─────────────────────────────────────────────────────────────

function playAcceptableTone(): void {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.28, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  } catch {
    // Browser may block AudioContext without a user gesture — silently ignore
  }
}

function playUnacceptableTone(): void {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(220, ctx.currentTime + 0.6);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);
  } catch {
    // Silently ignore
  }
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ExercisePage() {
  const router = useRouter();
  const { id } = router.query as { id?: string };
  const user = useAuth();
  const { cycleTheme, themeLabel, themeIcon } = useTheme();

  const generatedJsRef = useRef<string>('');
  const [resetSignal, setResetSignal] = useState(0);
  const [overrideCode, setOverrideCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [feedbackResult, setFeedbackResult] = useState<ClaudeEvalResponse | null>(null);
  const [pastAttempts, setPastAttempts] = useState<Attempt[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Redirect if not signed in
  useEffect(() => {
    if (user === null) {
      router.replace('/');
    }
  }, [user, router]);

  // Load attempt history once user + id are known
  useEffect(() => {
    if (user && id) {
      setPastAttempts(getAttempts(user.uid, id));
    }
  }, [user, id]);

  // Play audio and fire confetti when feedback arrives
  useEffect(() => {
    if (!feedbackResult) return;
    if (feedbackResult.status === 'acceptable') {
      playAcceptableTone();
      import('canvas-confetti').then(({ default: confetti }) => {
        confetti({
          particleCount: 160,
          spread: 80,
          origin: { y: 0.55 },
          colors: ['#00C853', '#ffffff', '#69F0AE', '#00E676', '#B9F6CA'],
        });
        setTimeout(() => {
          confetti({ particleCount: 80, angle: 60, spread: 55, origin: { x: 0, y: 0.65 } });
          confetti({ particleCount: 80, angle: 120, spread: 55, origin: { x: 1, y: 0.65 } });
        }, 300);
      });
    } else {
      playUnacceptableTone();
    }
  }, [feedbackResult]);

  // Stable callback — must be defined before any early return (React rules of hooks)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const handleCodeChange = useCallback((code: string) => {
    generatedJsRef.current = code;
  }, []);

  const exercise = id ? exercises.find((e) => e.id === id) : undefined;

  if (!user || !exercise) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-400">Loading…</p>
      </div>
    );
  }

  // Resolve per-student variant
  const variant = resolveVariant(exercise, user.uid);

  // ---------- helpers ----------

  function getNextExercise(): Exercise | undefined {
    return exercises
      .sort((a, b) => a.order - b.order)
      .find((e) => e.order === exercise!.order + 1);
  }

  function hasNextExercise(): boolean {
    return !!getNextExercise();
  }

  // ---------- submit ----------

  async function handleSubmit() {
    setSubmitError('');
    const generatedJs = generatedJsRef.current;

    if (!generatedJs.trim()) {
      setSubmitError('Add some blocks to the workspace first, then submit.');
      return;
    }

    setSubmitting(true);

    // 1. Deterministic checks (client-side, instant)
    const { passed: detPassed, failedChecks } = runChecks(generatedJs, variant.checks);

    // 2. Call Claude via the API route
    let evalResult: ClaudeEvalResponse;
    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseId: exercise!.id,
          generatedJs,
          deterministicResult: detPassed ? 'pass' : 'fail',
          failedChecks,
          overrideCode: overrideCode.trim() || undefined,
          variantDirections: variant.directions,
          variantRubric: variant.rubric,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          (body as { error?: string }).error ?? `Server error ${res.status}`
        );
      }

      evalResult = await res.json();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Submission failed. Try again.';
      setSubmitError(message);
      setSubmitting(false);
      return;
    }

    // 3. Persist attempt in localStorage
    const attempt: Attempt = {
      timestamp: new Date().toISOString(),
      generatedJs,
      deterministicResult: detPassed ? 'pass' : 'fail',
      failedChecks,
      claudeStatus: evalResult.status,
      finalStatus: evalResult.status,
      feedback: evalResult.feedback,
      encouragement: evalResult.encouragement,
      misconception: evalResult.misconception,
      overrideApplied: evalResult.overrideApplied,
    };

    saveAttempt(user!.uid, exercise!.id, attempt);
    setPastAttempts(getAttempts(user!.uid, exercise!.id));

    // 4. Show feedback panel
    setFeedbackResult(evalResult);
    setSubmitting(false);
  }

  // ---------- feedback panel actions ----------

  function handleTryAgain() {
    // Close the feedback panel — workspace keeps its current blocks untouched
    setFeedbackResult(null);
    setOverrideCode('');
  }

  function handleContinue() {
    const next = getNextExercise();
    const progress = getProgress(user!.uid);

    if (
      feedbackResult?.status === 'acceptable' &&
      next &&
      progress.completedExercises.includes(exercise!.id)
    ) {
      router.push(`/exercise/${next.id}`);
    } else {
      router.push('/');
    }
  }

  // ---------- render ----------

  return (
    // h-screen locks the page to the viewport so the workspace fills the full height
    <div className="h-screen bg-gray-50 flex flex-col">

      {/* Header — full width, fixed height */}
      <header className="bg-white border-b border-gray-200 flex-shrink-0 z-10">
        <div className="w-full px-4 sm:px-6 h-14 flex items-center gap-3">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors flex-shrink-0"
            aria-label="Back to exercise list"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            All Exercises
          </button>
          <span className="text-gray-200 flex-shrink-0">|</span>
          <h1 className="text-sm font-semibold text-gray-900 truncate flex-1">
            {exercise.order}. {exercise.title}
            {variant.version && (
              <span className="ml-2 text-xs font-normal text-gray-400">
                Version {variant.version}
              </span>
            )}
          </h1>
          <button
            onClick={cycleTheme}
            title={`Theme: ${themeLabel}`}
            className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 bg-white text-sm hover:bg-gray-50 transition-colors"
            aria-label="Cycle color theme"
          >
            {themeIcon}
          </button>
        </div>
      </header>

      {/* Body — fills remaining height, splits into left panel + workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">

        {/* ── Left panel: instructions + submit/feedback ── */}
        <aside className="lg:w-80 xl:w-96 flex-shrink-0 flex flex-col gap-4 p-4 sm:p-5 overflow-y-auto border-b lg:border-b-0 lg:border-r border-gray-200">

          {/* Exercise info + directions */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Exercise {exercise.order}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-medium capitalize">
                {exercise.skillTag}
              </span>
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-3">
              {exercise.title}
            </h2>
            <div className="prose prose-sm prose-gray max-w-none text-gray-700">
              <ReactMarkdown>{variant.directions}</ReactMarkdown>
            </div>
          </div>

          {/* Submit card — hidden when feedback is showing */}
          {!feedbackResult && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-4">
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full py-3 px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg text-base transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
                      <path fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" className="opacity-75" />
                    </svg>
                    Evaluating…
                  </span>
                ) : (
                  'Submit'
                )}
              </button>

              {submitError && (
                <p className="text-sm text-red-600">{submitError}</p>
              )}

              {/* Teacher override — deliberately small and unobtrusive */}
              <div>
                <label htmlFor="override-code" className="block text-xs text-gray-400 mb-1">
                  Override code
                </label>
                <input
                  id="override-code"
                  type="text"
                  value={overrideCode}
                  onChange={(e) => setOverrideCode(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-md px-2.5 py-1.5 text-gray-600 focus:outline-none focus:ring-1 focus:ring-gray-300"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
            </div>
          )}

          {/* Inline feedback panel — replaces submit card after submission */}
          {feedbackResult && (
            <FeedbackScreen
              result={feedbackResult}
              exerciseTitle={exercise.title}
              hasNextExercise={hasNextExercise()}
              onTryAgain={handleTryAgain}
              onContinue={handleContinue}
              onBackToList={() => router.push('/')}
            />
          )}

          {/* Attempt history (collapsible) */}
          {pastAttempts.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="w-full flex items-center justify-between px-5 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <span>Past attempts ({pastAttempts.length})</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-4 w-4 transition-transform ${showHistory ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showHistory && (
                <div className="px-5 pb-4 flex flex-col gap-2">
                  {[...pastAttempts].reverse().map((attempt, i) => (
                    <div key={i} className="text-xs border border-gray-100 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`font-semibold ${
                            attempt.finalStatus === 'acceptable'
                              ? 'text-green-600'
                              : 'text-yellow-700'
                          }`}
                        >
                          {attempt.finalStatus === 'acceptable' ? 'Acceptable' : 'Not yet'}
                        </span>
                        <span className="text-gray-400">
                          {new Date(attempt.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-gray-600 leading-snug">{attempt.feedback}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>

        {/* ── Blockly workspace — fills the remaining width and full height ── */}
        <main className="flex-1 min-h-0 p-4 sm:p-5 overflow-hidden">
          <BlocklyWorkspace
            exerciseId={exercise.id}
            starterXml={variant.starterXml}
            uid={user.uid}
            onCodeChange={handleCodeChange}
            resetSignal={resetSignal}
          />
        </main>
      </div>
    </div>
  );
}
