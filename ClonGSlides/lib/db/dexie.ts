import Dexie, { type Table } from 'dexie';
import type { Deck, Slide } from '@/types/domain';

export class ClonGSlidesDB extends Dexie {
  decks!: Table<Deck, string>;
  slides!: Table<Slide, string>;

  constructor() {
    super('ClonGSlidesDB');

    this.version(1).stores({
      /**
       * decks — indexed by id (primary key) and updatedAt for sorted list queries.
       */
      decks: 'id, updatedAt',
      /**
       * slides — indexed by:
       *   id          → primary key
       *   deckId      → filter all slides for a deck
       *   [deckId+order] → compound index for ordered queries within a deck
       */
      slides: 'id, deckId, [deckId+order]',
    });
  }
}

/**
 * Singleton database instance.
 * Only instantiated on the client side (Dexie uses IndexedDB).
 */
export const db = new ClonGSlidesDB();
