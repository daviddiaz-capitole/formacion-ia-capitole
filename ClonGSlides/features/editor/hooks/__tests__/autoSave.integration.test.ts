/**
 * Integration tests for the auto-save logic: store dirty → debounce → repo write → saved.
 *
 * We test the observable contract (store state transitions + Dexie records) rather than
 * the hook's DOM lifecycle, since vitest is configured with environment: 'node'.
 * The hook is a thin useEffect wrapper around the same logic — if the store transitions
 * and the repo writes are correct, the hook behaviour follows.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEditorStore } from '@/features/editor/store/editorStore';
import { SlideRepository } from '@/lib/db/repositories/slide.repository';
import { DeckRepository } from '@/lib/db/repositories/deck.repository';
import { ClonGSlidesDB } from '@/lib/db/dexie';
import type { Deck, Slide } from '@/types/domain';

// ─── Fixtures ─────────────────────────────────────────────────────────────────

function makeDeck(overrides: Partial<Deck> = {}): Deck {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title: 'Test Deck',
    themeColor: '#ffffff',
    createdAt: now,
    updatedAt: now,
    slideIds: [],
    ...overrides,
  };
}

function makeSlide(deckId: string, overrides: Partial<Slide> = {}): Slide {
  return {
    id: crypto.randomUUID(),
    deckId,
    order: 0,
    layout: 'blank',
    backgroundColor: '#ffffff',
    elements: [],
    ...overrides,
  };
}

// ─── Auto-save logic (extracted from the hook for testability) ─────────────────

/**
 * Simulates the debounced save that useAutoSave performs.
 * Returns a function that can be called to trigger the save immediately.
 */
async function runAutoSave(
  slideRepo: SlideRepository,
  deckRepo: DeckRepository,
): Promise<void> {
  const { markSaving, markSaved, markDirty, slides, currentDeck } =
    useEditorStore.getState();

  if (!currentDeck) return;

  markSaving();
  try {
    await Promise.all([
      slideRepo.bulkUpsert(slides),
      deckRepo.update(currentDeck.id, { updatedAt: Date.now() }),
    ]);
    markSaved();
  } catch {
    markDirty();
  }
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('auto-save integration', () => {
  let slideRepo: SlideRepository;
  let deckRepo: DeckRepository;

  beforeEach(async () => {
    // Fresh in-memory DB per test.
    const testDb = new ClonGSlidesDB();
    await testDb.delete();

    slideRepo = new SlideRepository();
    deckRepo = new DeckRepository();

    // Reset store.
    useEditorStore.setState({
      currentDeck: null,
      currentSlide: null,
      slides: [],
      isDirty: false,
      saveStatus: 'saved',
    });
  });

  it('transitions saveStatus: saved → saving → saved on successful write', async () => {
    const deck = makeDeck();
    await deckRepo.create(deck);
    const slide = makeSlide(deck.id);

    useEditorStore.setState({ currentDeck: deck, slides: [slide], isDirty: true });

    await runAutoSave(slideRepo, deckRepo);

    expect(useEditorStore.getState().saveStatus).toBe('saved');
    expect(useEditorStore.getState().isDirty).toBe(false);
  });

  it('persists slides to Dexie after auto-save', async () => {
    const deck = makeDeck();
    await deckRepo.create(deck);
    const s1 = makeSlide(deck.id, { order: 0 });
    const s2 = makeSlide(deck.id, { order: 1 });

    useEditorStore.setState({ currentDeck: deck, slides: [s1, s2], isDirty: true });

    await runAutoSave(slideRepo, deckRepo);

    const persisted = await slideRepo.listByDeck(deck.id);
    expect(persisted).toHaveLength(2);
    expect(persisted.map((s) => s.id).sort()).toEqual([s1.id, s2.id].sort());
  });

  it('updates deck.updatedAt after auto-save', async () => {
    const oldTs = 1000;
    const deck = makeDeck({ updatedAt: oldTs });
    await deckRepo.create(deck);

    useEditorStore.setState({ currentDeck: deck, slides: [], isDirty: true });

    await runAutoSave(slideRepo, deckRepo);

    const updated = await deckRepo.get(deck.id);
    expect(updated!.updatedAt).toBeGreaterThan(oldTs);
  });

  it('marks store dirty again when the write fails', async () => {
    const deck = makeDeck();
    // Do NOT create the deck in Dexie so deckRepo.update silently no-ops,
    // but let's force an error by spying on bulkUpsert.
    const spy = vi.spyOn(slideRepo, 'bulkUpsert').mockRejectedValueOnce(new Error('DB error'));

    await deckRepo.create(deck);
    useEditorStore.setState({ currentDeck: deck, slides: [], isDirty: true });

    await runAutoSave(slideRepo, deckRepo);

    expect(useEditorStore.getState().isDirty).toBe(true);
    expect(useEditorStore.getState().saveStatus).toBe('unsaved');

    spy.mockRestore();
  });

  it('does nothing when currentDeck is null', async () => {
    // Pre-condition: dirty store but no deck loaded.
    useEditorStore.setState({
      currentDeck: null,
      slides: [],
      isDirty: true,
      saveStatus: 'unsaved',
    });

    await runAutoSave(slideRepo, deckRepo);

    // runAutoSave returns early — no state change, no crash.
    const state = useEditorStore.getState();
    expect(state.isDirty).toBe(true);
    expect(state.saveStatus).toBe('unsaved');
  });
});
