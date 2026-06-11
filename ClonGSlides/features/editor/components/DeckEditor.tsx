'use client';

import { useEffect, useCallback, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { useEditorStore } from '@/features/editor/store/editorStore';
import { useAutoSave } from '@/features/editor/hooks/useAutoSave';
import { DeckRepository } from '@/lib/db/repositories/deck.repository';
import { SlideRepository } from '@/lib/db/repositories/slide.repository';
import { SlidePanel } from './SlidePanel';
import { SlideCanvas } from './SlideCanvas';
import { SaveIndicator } from './SaveIndicator';
import { randomId } from '@/lib/utils/id';
import type { Slide } from '@/types/domain';

const deckRepo = new DeckRepository();
const slideRepo = new SlideRepository();

function createDefaultSlide(deckId: string): Slide {
  return {
    id: randomId(),
    deckId,
    order: 0,
    layout: 'title-body',
    backgroundColor: '#ffffff',
    elements: [],
  };
}

interface DeckEditorProps {
  deckId: string;
}

export function DeckEditor({ deckId }: DeckEditorProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Store selectors
  const currentDeck = useEditorStore((s) => s.currentDeck);
  const slides = useEditorStore((s) => s.slides);
  const setCurrentDeck = useEditorStore((s) => s.setCurrentDeck);
  const setSlides = useEditorStore((s) => s.setSlides);
  const setCurrentSlide = useEditorStore((s) => s.setCurrentSlide);
  const updateSlide = useEditorStore((s) => s.updateSlide);
  const reorderSlides = useEditorStore((s) => s.reorderSlides);
  const markDirty = useEditorStore((s) => s.markDirty);

  // Mount auto-save hook — watches isDirty and persists debounced
  useAutoSave();

  // ── Load deck + slides on mount ──────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const deck = await deckRepo.get(deckId);

        if (!deck) {
          // Deck not found — redirect to home
          router.replace('/');
          return;
        }

        if (cancelled) return;

        setCurrentDeck(deck);

        let deckSlides = await slideRepo.listByDeck(deckId);

        if (cancelled) return;

        // Auto-create first slide if deck has none
        if (deckSlides.length === 0) {
          const firstSlide = createDefaultSlide(deckId);
          await slideRepo.bulkUpsert([firstSlide]);
          deckSlides = [firstSlide];
        }

        setSlides(deckSlides);
        setCurrentSlide(deckSlides[0]);
      } catch (err) {
        console.error('[DeckEditor] load failed:', err);
        router.replace('/');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckId]);

  // ── Inline title editing ─────────────────────────────────────────────────

  function handleTitleBlur(e: React.FocusEvent<HTMLInputElement>) {
    const newTitle = e.target.value.trim();
    if (!currentDeck) return;

    if (!newTitle) {
      // Revert to original on empty
      e.target.value = currentDeck.title;
      return;
    }

    if (newTitle !== currentDeck.title) {
      setCurrentDeck({ ...currentDeck, title: newTitle });
      markDirty();
    }
  }

  function handleTitleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
    if (e.key === 'Escape') {
      if (currentDeck) e.currentTarget.value = currentDeck.title;
      e.currentTarget.blur();
    }
  }

  // ── Manual save via Ctrl+S / Cmd+S ──────────────────────────────────────

  const handleManualSave = useCallback(async () => {
    if (!currentDeck) return;
    markDirty(); // triggers auto-save debounce
  }, [currentDeck, markDirty]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleManualSave();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleManualSave]);

  // ── Render ───────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-600 border-t-blue-500" />
      </div>
    );
  }

  if (!currentDeck) return null;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gray-950 text-gray-100">
      {/* ── Top bar ───────────────────────────────────────────────────────── */}
      <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-gray-700 bg-gray-900 px-4 gap-4">
        {/* Back to dashboard */}
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-200"
          aria-label="Back to dashboard"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Decks
        </Link>

        {/* Deck title — editable inline */}
        <input
          ref={titleInputRef}
          type="text"
          defaultValue={currentDeck.title}
          onBlur={handleTitleBlur}
          onKeyDown={handleTitleKeyDown}
          className="flex-1 max-w-sm truncate rounded bg-transparent px-2 py-0.5 text-sm font-semibold text-gray-100 outline-none ring-0 transition-shadow hover:ring-1 hover:ring-gray-600 focus:ring-1 focus:ring-blue-500 text-center"
          aria-label="Deck title"
        />

        {/* Save indicator */}
        <div className="flex items-center gap-3">
          <SaveIndicator />
        </div>
      </header>

      {/* ── Main editor area ─────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel: slide thumbnails */}
        <SlidePanel />

        {/* Center: slide canvas */}
        <SlideCanvas />
      </div>
    </div>
  );
}
