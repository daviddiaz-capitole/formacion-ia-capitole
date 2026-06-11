import type { Deck } from '@/types/domain';
import { db } from '@/lib/db/dexie';
import type { IDeckRepository } from './interfaces';

export class DeckRepository implements IDeckRepository {
  async create(deck: Deck): Promise<Deck> {
    await db.decks.add(deck);
    return deck;
  }

  async get(id: string): Promise<Deck | undefined> {
    return db.decks.get(id);
  }

  async list(): Promise<Deck[]> {
    // Dexie orderBy + reverse gives descending sort on the indexed updatedAt field.
    return db.decks.orderBy('updatedAt').reverse().toArray();
  }

  async update(
    id: string,
    patch: Partial<Omit<Deck, 'id' | 'createdAt'>>,
  ): Promise<void> {
    await db.decks.update(id, patch);
  }

  async delete(id: string): Promise<void> {
    await db.decks.delete(id);
  }
}
