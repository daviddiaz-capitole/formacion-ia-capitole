import Dexie from 'dexie';
import type { Slide } from '@/types/domain';
import { db } from '@/lib/db/dexie';
import type { ISlideRepository } from './interfaces';

export class SlideRepository implements ISlideRepository {
  /**
   * Returns slides for a deck ordered by the compound index [deckId+order].
   * Dexie's compound index guarantees ascending order on the second key part.
   */
  async listByDeck(deckId: string): Promise<Slide[]> {
    return db.slides
      .where('[deckId+order]')
      .between([deckId, Dexie.minKey], [deckId, Dexie.maxKey])
      .toArray();
  }

  /**
   * Insert or replace slides in a single read-write transaction.
   * Suitable for initial creation, auto-save flushes, and reorder operations.
   */
  async bulkUpsert(slides: Slide[]): Promise<void> {
    await db.transaction('rw', db.slides, async () => {
      await db.slides.bulkPut(slides);
    });
  }

  async delete(id: string): Promise<void> {
    await db.slides.delete(id);
  }
}
