import type { Deck, Slide } from '@/types/domain';

// ─── Deck Repository ──────────────────────────────────────────────────────────

export interface IDeckRepository {
  /**
   * Persist a new deck and return it.
   */
  create(deck: Deck): Promise<Deck>;

  /**
   * Retrieve a single deck by its ID.
   * Returns undefined if not found.
   */
  get(id: string): Promise<Deck | undefined>;

  /**
   * Return all decks sorted by updatedAt descending.
   */
  list(): Promise<Deck[]>;

  /**
   * Apply a partial update to an existing deck.
   * Callers must update updatedAt themselves when relevant.
   */
  update(id: string, patch: Partial<Omit<Deck, 'id' | 'createdAt'>>): Promise<void>;

  /**
   * Permanently delete a deck by ID.
   * Does NOT cascade-delete slides — callers must handle that.
   */
  delete(id: string): Promise<void>;
}

// ─── Slide Repository ─────────────────────────────────────────────────────────

export interface ISlideRepository {
  /**
   * Return all slides belonging to a deck, ordered by `order` ascending.
   */
  listByDeck(deckId: string): Promise<Slide[]>;

  /**
   * Insert or replace slides in bulk within a single transaction.
   * Used for both initial creation and reorder/auto-save flushes.
   */
  bulkUpsert(slides: Slide[]): Promise<void>;

  /**
   * Permanently delete a single slide by ID.
   */
  delete(id: string): Promise<void>;
}
