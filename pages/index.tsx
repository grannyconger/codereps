import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { useAuth } from '../lib/auth-context';
import { useTheme } from '../lib/theme-context';
import { getProgress } from '../lib/storage';
import ExerciseCard, { type ExerciseStatus } from '../components/ExerciseCard';
import exercisesData from '../data/exercises.json';
import type { Exercise, ProgressData } from '../lib/types';

const exercises = (exercisesData as Exercise[]).sort((a, b) => a.order - b.order);

export default function HomePage() {
  const user = useAuth();
  const router = useRouter();
  const { cycleTheme, themeLabel, themeIcon } = useTheme();
  const [progress, setProgress] = useState<ProgressData>({
    completedExercises: [],
    attempts: {},
  });
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState('');

  useEffect(() => {
    if (user) {
      setProgress(getProgress(user.uid));
    }
  }, [user]);

  async function handleSignIn() {
    setSigningIn(true);
    setSignInError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sign-in failed.';
      setSignInError(message);
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
  }

  function getExerciseStatus(exercise: Exercise): ExerciseStatus {
    if (progress.completedExercises.includes(exercise.id)) return 'completed';
    if (exercise.order === 1) return 'unlocked';
    const prev = exercises.find((e) => e.order === exercise.order - 1);
    if (prev && progress.completedExercises.includes(prev.id)) return 'unlocked';
    return 'locked';
  }

  // ---------- Sign-in screen ----------
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
        {/* Theme toggle in corner */}
        <button
          onClick={cycleTheme}
          title={`Theme: ${themeLabel}`}
          className="fixed top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full border border-gray-200 bg-white text-base hover:bg-gray-50 transition-colors"
          aria-label="Cycle color theme"
        >
          {themeIcon}
        </button>

        <div className="max-w-sm w-full text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">CodeReps</h1>
          <p className="text-gray-500 mb-2 text-base">
            Classroom coding practice — one rep at a time.
          </p>
          <p className="text-xs text-gray-400 mb-10">Unit 6 · Lesson 2 · Working with Lists</p>

          <button
            onClick={handleSignIn}
            disabled={signingIn}
            className="w-full flex items-center justify-center gap-3 px-6 py-3.5 border border-gray-300 rounded-xl text-base font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
          >
            {/* Google logo */}
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {signingIn ? 'Signing in…' : 'Sign in with Google'}
          </button>

          {signInError && (
            <p className="mt-4 text-sm text-red-600">{signInError}</p>
          )}

          <p className="mt-8 text-xs text-gray-400">
            Use any Google account. No special setup required.
          </p>
        </div>
      </div>
    );
  }

  // ---------- Exercise list ----------
  const completedCount = progress.completedExercises.length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header — full width */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="w-full px-6 sm:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-gray-900">CodeReps</h1>
            <span className="hidden sm:block text-xs text-gray-400 border border-gray-200 rounded-full px-2.5 py-0.5">
              Unit 6 · Lesson 2
            </span>
          </div>
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button
              onClick={cycleTheme}
              title={`Theme: ${themeLabel}`}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 bg-white text-sm hover:bg-gray-50 transition-colors"
              aria-label="Cycle color theme"
            >
              {themeIcon}
            </button>
            {user.photoURL && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.photoURL}
                alt={user.displayName ?? 'User'}
                className="w-7 h-7 rounded-full"
                referrerPolicy="no-referrer"
              />
            )}
            <span className="text-sm text-gray-600 hidden sm:inline">
              {user.displayName ?? user.email}
            </span>
            <button
              onClick={handleSignOut}
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Main content — full width with generous padding */}
      <main className="w-full px-6 sm:px-8 py-8">
        {/* Progress summary */}
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900">Exercises</h2>
          <p className="mt-1 text-sm text-gray-500">
            {completedCount} of {exercises.length} completed
          </p>
          <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden max-w-2xl">
            <div
              className="h-full bg-green-500 rounded-full transition-all duration-500"
              style={{ width: `${(completedCount / exercises.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Exercise cards — responsive grid for full-width use */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {exercises.map((exercise) => {
            const status = getExerciseStatus(exercise);
            const attemptCount = (progress.attempts[exercise.id] ?? []).length;

            return (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                status={status}
                attemptCount={attemptCount}
                onClick={() => router.push(`/exercise/${exercise.id}`)}
              />
            );
          })}
        </div>

        {completedCount === exercises.length && (
          <div className="mt-8 text-center p-6 bg-green-50 border border-green-200 rounded-xl max-w-md mx-auto">
            <p className="text-2xl font-bold text-green-800">All done! 🎉</p>
            <p className="mt-2 text-green-700 text-sm">
              You&apos;ve completed all exercises. Great work!
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
