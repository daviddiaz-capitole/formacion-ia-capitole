import type { GeneratedDeck } from '@/features/ai/schema';

/**
 * Typed error thrown by generateDeck when the API call fails.
 */
export class AiGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiGenerationError';
  }
}

/**
 * Calls POST /api/ai/generate and returns the validated GeneratedDeck.
 * Throws AiGenerationError on any failure (network, 4xx, 5xx, or schema mismatch).
 */
export async function generateDeck(prompt: string): Promise<GeneratedDeck> {
  let response: Response;
  try {
    response = await fetch('/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
  } catch {
    throw new AiGenerationError(
      'Network error. Please check your connection and try again.',
    );
  }

  let data: { ok: boolean; deck?: GeneratedDeck; error?: string };
  try {
    data = (await response.json()) as typeof data;
  } catch {
    throw new AiGenerationError('Unexpected response from the server.');
  }

  if (!response.ok || !data.ok) {
    throw new AiGenerationError(
      data.error ?? `Unexpected server error (HTTP ${response.status})`,
    );
  }

  if (!data.deck) {
    throw new AiGenerationError('Server returned an empty deck. Please try again.');
  }

  return data.deck;
}
