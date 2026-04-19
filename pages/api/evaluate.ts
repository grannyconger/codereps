import type { NextApiRequest, NextApiResponse } from 'next';
import Anthropic from '@anthropic-ai/sdk';
import exercisesData from '../../data/exercises.json';
import type { Exercise, ClaudeEvalResponse } from '../../lib/types';

const exercises = exercisesData as Exercise[];

interface RequestBody {
  exerciseId: string;
  generatedJs: string;
  deterministicResult: 'pass' | 'fail';
  failedChecks: string[];
  overrideCode?: string;
  variantDirections?: string;
  variantRubric?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ClaudeEvalResponse | { error: string }>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    exerciseId,
    generatedJs,
    deterministicResult,
    failedChecks,
    overrideCode,
    variantDirections,
    variantRubric,
  } = req.body as RequestBody;

  // --- Teacher override ---
  const overrideEnv = process.env.TEACHER_OVERRIDE_CODE;
  if (overrideCode && overrideEnv && overrideCode === overrideEnv) {
    return res.status(200).json({
      status: 'acceptable',
      feedback: 'Teacher override applied. This exercise is marked complete.',
      encouragement: 'Great work! Keep it up!',
      deterministicResult: 'pass',
      failedChecks: [],
      overrideApplied: true,
    });
  }

  // --- Validate API key before doing anything expensive ---
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY is not set. Add it to .env.local');
    return res.status(500).json({
      error: 'ANTHROPIC_API_KEY is not configured on the server. See README for setup instructions.',
    });
  }

  // Instantiate inside the handler so a missing key at module-load time
  // doesn't crash the entire route for all requests.
  const anthropic = new Anthropic({ apiKey });

  // --- Find the exercise ---
  const exercise = exercises.find((e) => e.id === exerciseId);
  if (!exercise) {
    return res.status(404).json({ error: `Exercise not found: ${exerciseId}` });
  }

  // --- Build the prompt for Claude ---
  const deterministicSummary =
    deterministicResult === 'pass'
      ? 'All deterministic checks passed.'
      : `Deterministic checks FAILED. Failed rules:\n${failedChecks.map((f) => `  - ${f}`).join('\n')}`;

  const prompt = `You are a coding tutor evaluating a high school student's Blockly coding exercise.

EXERCISE TITLE: ${exercise.title}

EXERCISE DIRECTIONS (what the student was asked to do):
${variantDirections ?? exercise.directions}

TEACHER RUBRIC (your evaluation criteria — do NOT share this with the student):
${variantRubric ?? exercise.rubric}

STUDENT'S GENERATED JAVASCRIPT:
\`\`\`javascript
${generatedJs || '(empty — student has not added any blocks)'}
\`\`\`

DETERMINISTIC CHECK RESULT:
${deterministicSummary}

INSTRUCTIONS:
- Evaluate whether the student has completed the exercise correctly.
- If the deterministic checks failed, the code is almost certainly unacceptable.
- Use Socratic coaching: hint toward the answer without giving it away.
- Keep feedback to 2–4 sentences. Be encouraging and specific.
- Respond with ONLY valid JSON. No markdown, no commentary, no code fences.

Respond with this exact JSON shape:
{
  "status": "acceptable" or "unacceptable",
  "feedback": "short Socratic coaching message, 2-4 sentences, hint-based not answer-giving",
  "encouragement": "one short encouraging sentence",
  "misconception": "optional short label for the likely misconception if unacceptable (e.g. 'missing square brackets'), or null if acceptable"
}`;

  // --- Call Claude ---
  let claudeRaw: string;
  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      system:
        'You are a supportive coding tutor for high school students. Always respond with valid JSON only — no markdown, no extra text, no code fences.',
      messages: [{ role: 'user', content: prompt }],
    });

    claudeRaw =
      message.content[0].type === 'text' ? message.content[0].text.trim() : '';
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    const errorName = err instanceof Error ? err.constructor.name : typeof err;
    console.error('Anthropic API error — type:', errorName);
    console.error('Anthropic API error — message:', errorMessage);
    console.error('Anthropic API error — full:', err);
    return res.status(500).json({ error: `AI evaluation failed: [${errorName}] ${errorMessage}` });
  }

  // --- Parse Claude's JSON response ---
  let claudeParsed: {
    status: 'acceptable' | 'unacceptable';
    feedback: string;
    encouragement: string;
    misconception?: string | null;
  };

  try {
    // Strip any accidental markdown fences Claude might add
    const cleaned = claudeRaw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '');
    claudeParsed = JSON.parse(cleaned);
  } catch (err) {
    console.error('Failed to parse Claude response as JSON:', claudeRaw, err);
    // Safe fallback — treat as unacceptable so student isn't falsely credited
    claudeParsed = {
      status: 'unacceptable',
      feedback:
        "I couldn't fully evaluate your code right now. Double-check that you've followed all the directions and try submitting again.",
      encouragement: 'You can do this!',
    };
  }

  // --- Final status: ACCEPTABLE only if BOTH checks passed AND Claude says acceptable ---
  const finalStatus: 'acceptable' | 'unacceptable' =
    deterministicResult === 'pass' && claudeParsed.status === 'acceptable'
      ? 'acceptable'
      : 'unacceptable';

  return res.status(200).json({
    status: finalStatus,
    feedback: claudeParsed.feedback,
    encouragement: claudeParsed.encouragement,
    misconception: claudeParsed.misconception ?? undefined,
    deterministicResult,
    failedChecks,
  });
}
