import './setup';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClonGSlidesDB } from '@/lib/db/dexie';
import type { Slide } from '@/types/domain';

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

describe('SlideRepository — compound index [deckId+order]', () => {
  let db: ClonGSlidesDB;

  beforeEach(async () => {
    db = new ClonGSlidesDB();
    await db.delete();
    db = new ClonGSlidesDB();
  });

  it('retrieves slides for a deck ordered by the compound index', async () => {
    const s0 = makeSlide({ deckId: 'deck-1', order: 0 });
    const s2 = makeSlide({ deckId: 'deck-1', order: 2 });
    const s1 = makeSlide({ deckId: 'deck-1', order: 1 });
    // Insert out of order intentionally.
    await db.slides.bulkAdd([s2, s0, s1]);

    const results = await db.slides
      .where('[deckId+order]')
      .between(['deck-1', -Infinity], ['deck-1', Infinity])
      .toArray();

    expect(results.map((s) => s.order)).toEqual([0, 1, 2]);
  });

  it('only returns slides for the requested deck', async () => {
    const deck1slide = makeSlide({ deckId: 'deck-1', order: 0 });
    const deck2slide = makeSlide({ deckId: 'deck-2', order: 0 });
    await db.slides.bulkAdd([deck1slide, deck2slide]);

    const results = await db.slides
      .where('[deckId+order]')
      .between(['deck-1', -Infinity], ['deck-1', Infinity])
      .toArray();

    expect(results).toHaveLength(1);
    expect(results[0].deckId).toBe('deck-1');
  });

  it('bulkPut replaces existing slides (upsert semantics)', async () => {
    const slide = makeSlide({ deckId: 'deck-1', order: 0, backgroundColor: '#000000' });
    await db.slides.add(slide);

    const updated = { ...slide, backgroundColor: '#ff0000' };
    await db.transaction('rw', db.slides, async () => {
      await db.slides.bulkPut([updated]);
    });

    const found = await db.slides.get(slide.id);
    expect(found!.backgroundColor).toBe('#ff0000');
  });

  it('deletes a slide by id', async () => {
    const slide = makeSlide();
    await db.slides.add(slide);
    await db.slides.delete(slide.id);
    const found = await db.slides.get(slide.id);
    expect(found).toBeUndefined();
  });
});
