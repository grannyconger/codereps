import type { CheckRule } from './types';

export interface ChecksResult {
  passed: boolean;
  failedChecks: string[];
}

/**
 * Run all deterministic checks against the generated JavaScript code.
 * ALL checks must pass for the overall result to be PASS.
 */
export function runChecks(code: string, checks: CheckRule[]): ChecksResult {
  const failedChecks: string[] = [];

  for (const check of checks) {
    let passed = false;

    switch (check.type) {
      case 'contains':
        passed = code.includes(check.value as string);
        if (!passed) {
          failedChecks.push(`Code must contain: "${check.value}"`);
        }
        break;

      case 'notContains':
        passed = !code.includes(check.value as string);
        if (!passed) {
          failedChecks.push(`Code must NOT contain: "${check.value}"`);
        }
        break;

      case 'regex': {
        try {
          const re = new RegExp(check.value as string);
          passed = re.test(code);
        } catch {
          // Malformed regex — treat as failed
          passed = false;
        }
        if (!passed) {
          failedChecks.push(`Code must match pattern: ${check.value}`);
        }
        break;
      }

      case 'minLength':
        passed = code.trim().length >= (check.value as number);
        if (!passed) {
          failedChecks.push(`Code must be at least ${check.value} characters long`);
        }
        break;

      default:
        // Unknown check type: pass silently so future check types don't break existing students
        passed = true;
    }
  }

  return {
    passed: failedChecks.length === 0,
    failedChecks,
  };
}
