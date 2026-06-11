'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Deck } from '@/types/domain';
import { DeckRepository } from '@/lib/db/repositories/deck.repository';

interface CreateDeckModalProps {
  onClose: () => void;
  onCreated?: (deck: Deck) => void;
}

const DEFAULT_THEME_COLOR = '#6366f1';

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

const repo = new DeckRepository();

export function CreateDeckModal({ onClose, onCreated }: CreateDeckModalProps) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [themeColor, setThemeColor] = useState(DEFAULT_THEME_COLOR);
  const [titleError, setTitleError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Focus title input on mount
  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function handleOverlayClick(e: React.MouseEvent) {
    if (e.target === overlayRef.current) onClose();
  }

  function validate(): boolean {
    if (!title.trim()) {
      setTitleError('Title is required');
      titleInputRef.current?.focus();
      return false;
    }
    setTitleError('');
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate() || submitting) return;

    setSubmitting(true);
    try {
      const now = Date.now();
      const newDeck: Deck = {
        id: generateId(),
        title: title.trim(),
        themeColor,
        createdAt: now,
        updatedAt: now,
        slideIds: [],
      };

      await repo.create(newDeck);
      onCreated?.(newDeck);
      router.push(`/editor/${newDeck.id}`);
    } catch (err) {
      console.error('Failed to create deck:', err);
      setTitleError('Failed to create deck. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-deck-title"
      onClick={handleOverlayClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-700 px-6 py-4">
          <h2
            id="create-deck-title"
            className="text-base font-semibold text-gray-100"
          >
            New Deck
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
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
          <div className="space-y-5 px-6 py-5">
            {/* Title field */}
            <div>
              <label
                htmlFor="deck-title"
                className="mb-1.5 block text-sm font-medium text-gray-300"
              >
                Title <span className="text-red-400">*</span>
              </label>
              <input
                ref={titleInputRef}
                id="deck-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (titleError) setTitleError('');
                }}
                placeholder="e.g. Q3 Product Review"
                maxLength={120}
                aria-describedby={titleError ? 'title-error' : undefined}
                aria-invalid={!!titleError}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3.5 py-2.5 text-sm text-gray-100 placeholder-gray-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 aria-[invalid=true]:border-red-500"
              />
              {titleError && (
                <p
                  id="title-error"
                  role="alert"
                  className="mt-1.5 text-xs text-red-400"
                >
                  {titleError}
                </p>
              )}
            </div>

            {/* Theme color field */}
            <div>
              <label
                htmlFor="deck-theme-color"
                className="mb-1.5 block text-sm font-medium text-gray-300"
              >
                Theme color{' '}
                <span className="text-xs font-normal text-gray-500">
                  (optional)
                </span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="deck-theme-color"
                  type="color"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="h-9 w-14 cursor-pointer rounded-lg border border-gray-700 bg-gray-800 p-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="font-mono text-xs text-gray-500">
                  {themeColor.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-gray-700 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Creating…' : 'Create Deck'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
