import type { Attempt, ProgressData } from './types';

const MAX_ATTEMPTS_PER_EXERCISE = 10;

function storageKey(uid: string): string {
  return `codereps_progress_${uid}`;
}

function loadProgress(uid: string): ProgressData {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw) return { completedExercises: [], attempts: {} };
    return JSON.parse(raw) as ProgressData;
  } catch {
    return { completedExercises: [], attempts: {} };
  }
}

function saveProgress(uid: string, data: ProgressData): void {
  try {
    localStorage.setItem(storageKey(uid), JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save progress to localStorage:', e);
  }
}

/** Returns the full progress object for a user. */
export function getProgress(uid: string): ProgressData {
  return loadProgress(uid);
}

/** Returns whether a specific exercise is marked completed. */
export function isExerciseCompleted(uid: string, exerciseId: string): boolean {
  const data = loadProgress(uid);
  return data.completedExercises.includes(exerciseId);
}

/** Returns the last N attempts for a specific exercise (most recent last). */
export function getAttempts(uid: string, exerciseId: string): Attempt[] {
  const data = loadProgress(uid);
  return data.attempts[exerciseId] ?? [];
}

/**
 * Saves a new attempt and, if the finalStatus is acceptable,
 * marks the exercise as completed. Trims history to the last 10 attempts.
 */
export function saveAttempt(uid: string, exerciseId: string, attempt: Attempt): void {
  const data = loadProgress(uid);

  // Append attempt
  const history = data.attempts[exerciseId] ?? [];
  history.push(attempt);

  // Keep only the most recent N
  if (history.length > MAX_ATTEMPTS_PER_EXERCISE) {
    history.splice(0, history.length - MAX_ATTEMPTS_PER_EXERCISE);
  }

  data.attempts[exerciseId] = history;

  // Mark completed if acceptable
  if (
    attempt.finalStatus === 'acceptable' &&
    !data.completedExercises.includes(exerciseId)
  ) {
    data.completedExercises.push(exerciseId);
  }

  saveProgress(uid, data);
}

/** Workspace XML helpers — stored separately from progress so they don't bloat the progress object. */
export function getWorkspaceXml(uid: string, exerciseId: string): string | null {
  try {
    return localStorage.getItem(`codereps_ws_${uid}_${exerciseId}`);
  } catch {
    return null;
  }
}

export function saveWorkspaceXml(uid: string, exerciseId: string, xml: string): void {
  try {
    localStorage.setItem(`codereps_ws_${uid}_${exerciseId}`, xml);
  } catch {
    // Quota exceeded — not critical
  }
}

export function clearWorkspaceXml(uid: string, exerciseId: string): void {
  try {
    localStorage.removeItem(`codereps_ws_${uid}_${exerciseId}`);
  } catch {
    // ignore
  }
}
