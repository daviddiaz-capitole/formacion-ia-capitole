import { create } from 'zustand';
import type { Deck, Slide, SlideElement } from '@/types/domain';

// ─── Save status ──────────────────────────────────────────────────────────────

export type SaveStatus = 'saved' | 'saving' | 'unsaved';

// ─── State shape ──────────────────────────────────────────────────────────────

export interface EditorState {
  /** The deck currently open in the editor. Null when no deck is open. */
  currentDeck: Deck | null;
  /** The slide currently selected/visible in the canvas. Null when no deck is open. */
  currentSlide: Slide | null;
  /** Ordered list of slides for the open deck. */
  slides: Slide[];
  /** True when in-memory state diverges from persisted state. */
  isDirty: boolean;
  /** Reflects the auto-save lifecycle. */
  saveStatus: SaveStatus;
}

// ─── Actions ──────────────────────────────────────────────────────────────────

export interface EditorActions {
  // Deck
  setCurrentDeck(deck: Deck | null): void;

  // Slide selection
  setCurrentSlide(slide: Slide | null): void;

  // Slides collection
  setSlides(slides: Slide[]): void;
  addSlide(slide: Slide): void;
  updateSlide(id: string, patch: Partial<Omit<Slide, 'id' | 'deckId'>>): void;
  deleteSlide(id: string): void;
  /**
   * Accepts the fully-reordered slide array (with updated `order` values) and
   * replaces the current slides. Marks the store dirty.
   */
  reorderSlides(slides: Slide[]): void;

  // Element mutation (convenience — avoids callers having to rebuild the slides array)
  updateElement(slideId: string, elementId: string, patch: Partial<SlideElement>): void;

  // Save status lifecycle
  markDirty(): void;
  markSaving(): void;
  markSaved(): void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export type EditorStore = EditorState & EditorActions;

export const useEditorStore = create<EditorStore>((set) => ({
  // ── Initial state ──────────────────────────────────────────────────────────
  currentDeck: null,
  currentSlide: null,
  slides: [],
  isDirty: false,
  saveStatus: 'saved',

  // ── Deck ───────────────────────────────────────────────────────────────────
  setCurrentDeck(deck) {
    set({ currentDeck: deck });
  },

  // ── Slide selection ────────────────────────────────────────────────────────
  setCurrentSlide(slide) {
    set({ currentSlide: slide });
  },

  // ── Slides collection ──────────────────────────────────────────────────────
  setSlides(slides) {
    set({ slides, isDirty: false, saveStatus: 'saved' });
  },

  addSlide(slide) {
    set((state) => ({
      slides: [...state.slides, slide],
      isDirty: true,
      saveStatus: 'unsaved',
    }));
  },

  updateSlide(id, patch) {
    set((state) => ({
      slides: state.slides.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      currentSlide:
        state.currentSlide?.id === id
          ? { ...state.currentSlide, ...patch }
          : state.currentSlide,
      isDirty: true,
      saveStatus: 'unsaved',
    }));
  },

  deleteSlide(id) {
    set((state) => {
      const remaining = state.slides
        .filter((s) => s.id !== id)
        .map((s, i) => ({ ...s, order: i }));
      const nextCurrent =
        state.currentSlide?.id === id
          ? (remaining[0] ?? null)
          : state.currentSlide;
      return {
        slides: remaining,
        currentSlide: nextCurrent,
        isDirty: true,
        saveStatus: 'unsaved',
      };
    });
  },

  reorderSlides(slides) {
    set({ slides, isDirty: true, saveStatus: 'unsaved' });
  },

  // ── Element mutation ───────────────────────────────────────────────────────
  updateElement(slideId, elementId, patch) {
    set((state) => {
      const updatedSlides = state.slides.map((s) => {
        if (s.id !== slideId) return s;
        return {
          ...s,
          elements: s.elements.map((el) =>
            el.id === elementId ? ({ ...el, ...patch } as typeof el) : el,
          ),
        };
      });
      const updatedSlide = updatedSlides.find((s) => s.id === slideId) ?? null;
      return {
        slides: updatedSlides,
        currentSlide:
          state.currentSlide?.id === slideId ? updatedSlide : state.currentSlide,
        isDirty: true,
        saveStatus: 'unsaved',
      };
    });
  },

  // ── Save status ────────────────────────────────────────────────────────────
  markDirty() {
    set({ isDirty: true, saveStatus: 'unsaved' });
  },

  markSaving() {
    set({ saveStatus: 'saving' });
  },

  markSaved() {
    set({ isDirty: false, saveStatus: 'saved' });
  },
}));
