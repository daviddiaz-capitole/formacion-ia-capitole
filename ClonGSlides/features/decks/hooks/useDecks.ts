'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Deck } from '@/types/domain';
import { DeckRepository } from '@/lib/db/repositories/deck.repository';

const repo = new DeckRepository();

export interface UseDecksReturn {
  decks: Deck[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  deleteDeck: (id: string) => Promise<void>;
}

export function useDecks(): UseDecksReturn {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const result = await repo.list();
      setDecks(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load decks');
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteDeck = useCallback(
    async (id: string) => {
      await repo.delete(id);
      await refresh();
    },
    [refresh],
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { decks, loading, error, refresh, deleteDeck };
}
