import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '@/features/editor/store/editorStore';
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

function makeSlide(overrides: Partial<Slide> = {}): Slide {
  return {
    id: crypto.randomUUID(),
    deckId: 'deck-1',
    order: 0,
    layout: 'blank',
    backgroundColor: '#ffffff',
    elements: [],
    ...overrides,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Reset Zustand store to initial state between tests. */
function resetStore(): void {
  useEditorStore.setState({
    currentDeck: null,
    currentSlide: null,
    slides: [],
    isDirty: false,
    saveStatus: 'saved',
  });
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('EditorStore', () => {
  beforeEach(resetStore);

  describe('initial state', () => {
    it('starts with null deck and empty slides', () => {
      const state = useEditorStore.getState();
      expect(state.currentDeck).toBeNull();
      expect(state.currentSlide).toBeNull();
      expect(state.slides).toHaveLength(0);
      expect(state.isDirty).toBe(false);
      expect(state.saveStatus).toBe('saved');
    });
  });

  describe('setCurrentDeck', () => {
    it('sets the current deck', () => {
      const deck = makeDeck({ title: 'My Deck' });
      useEditorStore.getState().setCurrentDeck(deck);
      expect(useEditorStore.getState().currentDeck).toEqual(deck);
    });

    it('clears the deck when null is passed', () => {
      useEditorStore.getState().setCurrentDeck(makeDeck());
      useEditorStore.getState().setCurrentDeck(null);
      expect(useEditorStore.getState().currentDeck).toBeNull();
    });
  });

  describe('setCurrentSlide', () => {
    it('sets the selected slide', () => {
      const slide = makeSlide();
      useEditorStore.getState().setCurrentSlide(slide);
      expect(useEditorStore.getState().currentSlide).toEqual(slide);
    });
  });

  describe('setSlides', () => {
    it('replaces the slides array and resets dirty state', () => {
      useEditorStore.getState().markDirty();
      const slides = [makeSlide({ order: 0 }), makeSlide({ order: 1 })];
      useEditorStore.getState().setSlides(slides);
      const state = useEditorStore.getState();
      expect(state.slides).toHaveLength(2);
      expect(state.isDirty).toBe(false);
      expect(state.saveStatus).toBe('saved');
    });
  });

  describe('addSlide', () => {
    it('appends a slide and marks the store dirty', () => {
      const slide = makeSlide();
      useEditorStore.getState().addSlide(slide);
      const state = useEditorStore.getState();
      expect(state.slides).toHaveLength(1);
      expect(state.slides[0]).toEqual(slide);
      expect(state.isDirty).toBe(true);
      expect(state.saveStatus).toBe('unsaved');
    });
  });

  describe('updateSlide', () => {
    it('patches the target slide and marks dirty', () => {
      const slide = makeSlide({ backgroundColor: '#000000' });
      useEditorStore.getState().setSlides([slide]);
      useEditorStore.getState().updateSlide(slide.id, { backgroundColor: '#ff0000' });
      const updated = useEditorStore.getState().slides[0];
      expect(updated.backgroundColor).toBe('#ff0000');
      expect(useEditorStore.getState().isDirty).toBe(true);
    });

    it('also updates currentSlide when it is the target', () => {
      const slide = makeSlide();
      useEditorStore.setState({ slides: [slide], currentSlide: slide });
      useEditorStore.getState().updateSlide(slide.id, { backgroundColor: '#123456' });
      expect(useEditorStore.getState().currentSlide?.backgroundColor).toBe('#123456');
    });

    it('does not touch currentSlide when a different slide is updated', () => {
      const a = makeSlide({ id: 'a' });
      const b = makeSlide({ id: 'b' });
      useEditorStore.setState({ slides: [a, b], currentSlide: a });
      useEditorStore.getState().updateSlide('b', { backgroundColor: '#abcdef' });
      expect(useEditorStore.getState().currentSlide?.id).toBe('a');
    });
  });

  describe('deleteSlide', () => {
    it('removes the slide and re-numbers order', () => {
      const a = makeSlide({ id: 'a', order: 0 });
      const b = makeSlide({ id: 'b', order: 1 });
      const c = makeSlide({ id: 'c', order: 2 });
      useEditorStore.getState().setSlides([a, b, c]);
      useEditorStore.getState().deleteSlide('b');
      const slides = useEditorStore.getState().slides;
      expect(slides).toHaveLength(2);
      expect(slides.map((s) => s.order)).toEqual([0, 1]);
      expect(useEditorStore.getState().isDirty).toBe(true);
    });

    it('sets currentSlide to first remaining when the current slide is deleted', () => {
      const a = makeSlide({ id: 'a', order: 0 });
      const b = makeSlide({ id: 'b', order: 1 });
      useEditorStore.setState({ slides: [a, b], currentSlide: a });
      useEditorStore.getState().deleteSlide('a');
      expect(useEditorStore.getState().currentSlide?.id).toBe('b');
    });

    it('sets currentSlide to null when the last slide is deleted', () => {
      const only = makeSlide({ id: 'only' });
      useEditorStore.setState({ slides: [only], currentSlide: only });
      useEditorStore.getState().deleteSlide('only');
      expect(useEditorStore.getState().currentSlide).toBeNull();
    });
  });

  describe('reorderSlides', () => {
    it('replaces slides with the reordered array and marks dirty', () => {
      const a = makeSlide({ id: 'a', order: 0 });
      const b = makeSlide({ id: 'b', order: 1 });
      useEditorStore.getState().setSlides([a, b]);
      const reordered = [
        { ...b, order: 0 },
        { ...a, order: 1 },
      ];
      useEditorStore.getState().reorderSlides(reordered);
      expect(useEditorStore.getState().slides[0].id).toBe('b');
      expect(useEditorStore.getState().isDirty).toBe(true);
    });
  });

  describe('updateElement', () => {
    it('patches an element within the target slide', () => {
      const element = {
        id: 'el-1',
        type: 'text' as const,
        slot: 'header',
        content: 'Hello',
        style: { fontSize: 24 },
      };
      const slide = makeSlide({ id: 's-1', elements: [element] });
      useEditorStore.setState({ slides: [slide], currentSlide: slide });
      useEditorStore.getState().updateElement('s-1', 'el-1', { content: 'World' });
      const updated = useEditorStore.getState().slides[0].elements[0];
      expect(updated.content).toBe('World');
      expect(useEditorStore.getState().isDirty).toBe(true);
    });

    it('also updates currentSlide elements when it is the target slide', () => {
      const element = {
        id: 'el-1',
        type: 'text' as const,
        slot: 'header',
        content: 'Before',
        style: { fontSize: 16 },
      };
      const slide = makeSlide({ id: 's-1', elements: [element] });
      useEditorStore.setState({ slides: [slide], currentSlide: slide });
      useEditorStore.getState().updateElement('s-1', 'el-1', { content: 'After' });
      expect(useEditorStore.getState().currentSlide?.elements[0].content).toBe('After');
    });
  });

  describe('save status actions', () => {
    it('markDirty sets isDirty=true and saveStatus=unsaved', () => {
      useEditorStore.getState().markDirty();
      expect(useEditorStore.getState().isDirty).toBe(true);
      expect(useEditorStore.getState().saveStatus).toBe('unsaved');
    });

    it('markSaving sets saveStatus=saving without clearing isDirty', () => {
      useEditorStore.getState().markDirty();
      useEditorStore.getState().markSaving();
      expect(useEditorStore.getState().saveStatus).toBe('saving');
      expect(useEditorStore.getState().isDirty).toBe(true);
    });

    it('markSaved sets isDirty=false and saveStatus=saved', () => {
      useEditorStore.getState().markDirty();
      useEditorStore.getState().markSaved();
      expect(useEditorStore.getState().isDirty).toBe(false);
      expect(useEditorStore.getState().saveStatus).toBe('saved');
    });
  });
});
