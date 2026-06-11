'use client';

import { useRouter } from 'next/navigation';
import type { Deck } from '@/types/domain';

interface DeckCardProps {
  deck: Deck;
  onDelete: (id: string) => void;
}

function formatRelativeDate(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay} days ago`;

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: diffDay > 365 ? 'numeric' : undefined,
  });
}

export function DeckCard({ deck, onDelete }: DeckCardProps) {
  const router = useRouter();

  function handleCardClick() {
    router.push(`/editor/${deck.id}`);
  }

  function handleDeleteClick(e: React.MouseEvent) {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Delete "${deck.title}"? This action cannot be undone.`,
    );
    if (confirmed) {
      onDelete(deck.id);
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={(e) => e.key === 'Enter' && handleCardClick()}
      className="group relative flex flex-col justify-between rounded-xl border border-gray-700 bg-gray-800 p-5 cursor-pointer transition-all duration-150 hover:border-blue-500 hover:shadow-lg hover:shadow-blue-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      {/* Theme color accent */}
      <div
        className="mb-4 h-1.5 w-10 rounded-full"
        style={{ backgroundColor: deck.themeColor || '#6366f1' }}
        aria-hidden
      />

      {/* Title */}
      <h3 className="text-base font-semibold text-gray-100 line-clamp-2 mb-1">
        {deck.title}
      </h3>

      {/* Meta */}
      <p className="text-xs text-gray-500 mt-auto pt-3">
        Updated {formatRelativeDate(deck.updatedAt)}
      </p>

      {/* Delete button — visible on hover */}
      <button
        type="button"
        onClick={handleDeleteClick}
        aria-label={`Delete "${deck.title}"`}
        className="absolute right-3 top-3 rounded-md p-1.5 text-gray-600 opacity-0 transition-opacity duration-150 hover:bg-red-900/40 hover:text-red-400 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
      </button>
    </div>
  );
}
