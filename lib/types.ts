export interface CheckRule {
  type: 'contains' | 'notContains' | 'regex' | 'minLength';
  value: string | number;
}

export interface ExerciseVariant {
  version: string;
  directions: string;
  starterXml: string;
  checks: CheckRule[];
  rubric: string;
}

export interface Exercise {
  id: string;
  title: string;
  directions: string;
  skillTag: string;
  starterXml: string;
  checks: CheckRule[];
  rubric: string;
  order: number;
  /** When present, the variant is picked per-student using UID. */
  variants?: ExerciseVariant[];
}

export interface Attempt {
  timestamp: string;
  generatedJs: string;
  deterministicResult: 'pass' | 'fail';
  failedChecks: string[];
  claudeStatus: 'acceptable' | 'unacceptable';
  finalStatus: 'acceptable' | 'unacceptable';
  feedback: string;
  encouragement: string;
  misconception?: string;
  overrideApplied?: boolean;
}

export interface ProgressData {
  completedExercises: string[];
  attempts: Record<string, Attempt[]>;
}

export interface ClaudeEvalResponse {
  status: 'acceptable' | 'unacceptable';
  feedback: string;
  encouragement: string;
  misconception?: string;
  deterministicResult: 'pass' | 'fail';
  failedChecks: string[];
  overrideApplied?: boolean;
}
