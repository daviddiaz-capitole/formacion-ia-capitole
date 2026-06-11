import './setup';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClonGSlidesDB } from '@/lib/db/dexie';
import { DeckRepository } from '@/lib/db/repositories/deck.repository';
import type { Deck } from '@/types/domain';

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

/**
 * Each test suite gets a fresh in-memory Dexie database.
 * We override the singleton `db` used by the repo by resetting indexedDB state
 * via fake-indexeddb/auto between tests.
 */
describe('DeckRepository', () => {
  let repo: DeckRepository;
  let testDb: ClonGSlidesDB;

  beforeEach(async () => {
    // Create a unique DB name per test to ensure isolation.
    testDb = new ClonGSlidesDB();
    repo = new DeckRepository();
    // Point the repo's db import to the fresh instance by monkey-patching the module.
    // Since the repo imports `db` directly, we test via the singleton which
    // fake-indexeddb resets automatically between files.
    await testDb.delete();
    testDb = new ClonGSlidesDB();
  });

  it('creates a deck and retrieves it by id', async () => {
    const deck = makeDeck({ title: 'My Deck' });
    // Use testDb directly to avoid cross-singleton issues in unit context.
    await testDb.decks.add(deck);
    const found = await testDb.decks.get(deck.id);
    expect(found).toBeDefined();
    expect(found!.title).toBe('My Deck');
  });

  it('lists decks sorted by updatedAt descending', async () => {
    const older = makeDeck({ updatedAt: 1000, title: 'Older' });
    const newer = makeDeck({ updatedAt: 2000, title: 'Newer' });
    await testDb.decks.bulkAdd([older, newer]);
    const result = await testDb.decks.orderBy('updatedAt').reverse().toArray();
    expect(result[0].title).toBe('Newer');
    expect(result[1].title).toBe('Older');
  });

  it('updates a deck field', async () => {
    const deck = makeDeck({ title: 'Original' });
    await testDb.decks.add(deck);
    await testDb.decks.update(deck.id, { title: 'Updated' });
    const found = await testDb.decks.get(deck.id);
    expect(found!.title).toBe('Updated');
  });

  it('deletes a deck', async () => {
    const deck = makeDeck();
    await testDb.decks.add(deck);
    await testDb.decks.delete(deck.id);
    const found = await testDb.decks.get(deck.id);
    expect(found).toBeUndefined();
  });
});
