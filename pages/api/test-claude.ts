import type { NextApiRequest, NextApiResponse } from 'next';
import Anthropic from '@anthropic-ai/sdk';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY is not set' });
  }

  const anthropic = new Anthropic({ apiKey });

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 64,
      messages: [{ role: 'user', content: 'say hello' }],
    });

    return res.status(200).json({ ok: true, response: message });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    const errorName = err instanceof Error ? err.constructor.name : typeof err;
    const errorDetails = err instanceof Error
      ? { ...err, name: err.name, message: err.message, stack: err.stack }
      : err;

    console.error('test-claude error:', err);

    return res.status(500).json({
      ok: false,
      errorType: errorName,
      errorMessage,
      errorDetails,
    });
  }
}
