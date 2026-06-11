'use client';

import { useEditorStore } from '@/features/editor/store/editorStore';
import type { SaveStatus } from '@/features/editor/store/editorStore';

const STATUS_CONFIG: Record<
  SaveStatus,
  { label: string; className: string; dotClass: string }
> = {
  saved: {
    label: 'Saved',
    className: 'text-green-400',
    dotClass: 'bg-green-400',
  },
  saving: {
    label: 'Saving…',
    className: 'text-gray-400',
    dotClass: 'bg-gray-400 animate-pulse',
  },
  unsaved: {
    label: 'Unsaved',
    className: 'text-orange-400',
    dotClass: 'bg-orange-400',
  },
};

export function SaveIndicator() {
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const { label, className, dotClass } = STATUS_CONFIG[saveStatus];

  return (
    <span
      className={`flex items-center gap-1.5 text-xs font-medium ${className}`}
      aria-live="polite"
      aria-label={`Save status: ${label}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden />
      {label}
    </span>
  );
}
