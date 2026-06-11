'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { generateDeck, AiGenerationError } from '@/features/ai/api/generateDeck';
import { mapGeneratedDeck } from '@/features/ai/utils/mapGeneratedDeck';
import { DeckRepository } from '@/lib/db/repositories/deck.repository';
import { SlideRepository } from '@/lib/db/repositories/slide.repository';

const MIN_PROMPT = 10;
const MAX_PROMPT = 1000;

interface GenerateDeckModalProps {
  onClose: () => void;
}

const deckRepo = new DeckRepository();
const slideRepo = new SlideRepository();

export function GenerateDeckModal({ onClose }: GenerateDeckModalProps) {
  const router = useRouter();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Close on Escape (only when not loading)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !loading) onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, loading]);

  function handleOverlayClick(e: React.MouseEvent) {
    if (!loading && e.target === overlayRef.current) onClose();
  }

  const promptLength = prompt.length;
  const isPromptValid = promptLength >= MIN_PROMPT && promptLength <= MAX_PROMPT;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isPromptValid || loading) return;

    setLoading(true);
    setError(null);

    try {
      const generated = await generateDeck(prompt);

      if (generated.slides.length === 0) {
        throw new AiGenerationError(
          'The AI returned an empty deck. Please try a different prompt.',
        );
      }

      const { deck, slides } = mapGeneratedDeck(generated);

      // Persist in a single atomic-style operation
      await deckRepo.create(deck);
      await slideRepo.bulkUpsert(slides);

      onClose();
      router.push(`/editor/${deck.id}`);
    } catch (err) {
      const message =
        err instanceof AiGenerationError
          ? err.message
          : 'Something went wrong. Please try again.';
      setError(message);
      setLoading(false);
    }
  }

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="generate-deck-title"
      onClick={handleOverlayClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-gray-700 bg-gray-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-700 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-violet-400"
              aria-hidden
            >
              <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
            </svg>
            <h2
              id="generate-deck-title"
              className="text-base font-semibold text-gray-100"
            >
              Generate with AI
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="px-6 py-5 space-y-4">
            {/* Prompt textarea */}
            <div>
              <label
                htmlFor="ai-prompt"
                className="mb-1.5 block text-sm font-medium text-gray-300"
              >
                Describe your presentation
              </label>
              <textarea
                ref={textareaRef}
                id="ai-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={loading}
                placeholder="Describe the presentation you want to create..."
                maxLength={MAX_PROMPT}
                rows={5}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3.5 py-2.5 text-sm text-gray-100 placeholder-gray-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500 resize-none disabled:cursor-not-allowed disabled:opacity-60"
              />
              {/* Character counter */}
              <div className="mt-1.5 flex items-center justify-between">
                <span
                  className={`text-xs ${
                    promptLength < MIN_PROMPT
                      ? 'text-gray-500'
                      : promptLength > MAX_PROMPT * 0.9
                        ? 'text-yellow-400'
                        : 'text-gray-500'
                  }`}
                >
                  {promptLength < MIN_PROMPT
                    ? `At least ${MIN_PROMPT} characters required`
                    : ' '}
                </span>
                <span
                  className={`text-xs tabular-nums ${
                    promptLength > MAX_PROMPT * 0.9
                      ? 'text-yellow-400'
                      : 'text-gray-600'
                  }`}
                >
                  {promptLength} / {MAX_PROMPT}
                </span>
              </div>
            </div>

            {/* Error state */}
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-800 bg-red-950/50 px-4 py-3 text-sm text-red-300"
              >
                {error}
              </div>
            )}

            {/* Loading state message */}
            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-3 rounded-lg border border-violet-800/50 bg-violet-950/30 px-4 py-3"
              >
                {/* Spinner */}
                <svg
                  className="h-4 w-4 shrink-0 animate-spin text-violet-400"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                <span className="text-sm text-violet-300">
                  Generating your deck...
                </span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-gray-700 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isPromptValid || loading}
              className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <>
                  <svg
                    className="h-3.5 w-3.5 animate-spin"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Generating...
                </>
              ) : (
                'Generate'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
