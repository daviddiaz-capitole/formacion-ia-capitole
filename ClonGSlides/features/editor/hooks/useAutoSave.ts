import { useEffect, useRef } from 'react';
import { useEditorStore } from '@/features/editor/store/editorStore';
import { SlideRepository } from '@/lib/db/repositories/slide.repository';
import { DeckRepository } from '@/lib/db/repositories/deck.repository';

const DEBOUNCE_MS = 500;

const slideRepo = new SlideRepository();
const deckRepo = new DeckRepository();

/**
 * Watches the editor store for dirty state and auto-saves to IndexedDB.
 *
 * Lifecycle:
 *   isDirty becomes true → debounce 500ms → saveStatus = 'saving'
 *   → bulkUpsert(slides) + deck.update(updatedAt) in parallel
 *   → saveStatus = 'saved', isDirty = false
 *
 * The hook is side-effect only. Mount it once at the DeckEditor page level.
 * Unmounting clears the pending debounce to prevent stale writes.
 */
export function useAutoSave(): void {
  const isDirty = useEditorStore((s) => s.isDirty);
  const slides = useEditorStore((s) => s.slides);
  const currentDeck = useEditorStore((s) => s.currentDeck);
  const markSaving = useEditorStore((s) => s.markSaving);
  const markSaved = useEditorStore((s) => s.markSaved);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isDirty) return;
    if (!currentDeck) return;

    // Clear any pending debounce from a previous edit burst.
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(async () => {
      markSaving();

      try {
        // Persist slides and bump deck.updatedAt in parallel.
        // SlideRepository.bulkUpsert is already transactional internally.
        await Promise.all([
          slideRepo.bulkUpsert(slides),
          deckRepo.update(currentDeck.id, { updatedAt: Date.now() }),
        ]);
        markSaved();
      } catch (err) {
        // On failure leave isDirty=true and saveStatus='unsaved' so the UI
        // can show a warning and the next edit cycle retries.
        console.error('[useAutoSave] persist failed:', err);
        // Re-mark dirty so the next change triggers another attempt.
        useEditorStore.getState().markDirty();
      }
    }, DEBOUNCE_MS);

    // Cleanup: cancel the pending timer when the component unmounts or the
    // effect re-runs (e.g. isDirty toggled off by an external reset).
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isDirty, slides, currentDeck, markSaving, markSaved]);
}
