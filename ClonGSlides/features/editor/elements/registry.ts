import type { SlideElement } from '@/types/domain';

/**
 * Minimal registry entry for each element type.
 * The render function receives the element and an onUpdate callback.
 * This is intentionally a thin interface — add fields as new element
 * types require them (e.g. icon, defaultStyle, editorConfig).
 */
export interface ElementRegistryEntry<T extends SlideElement = SlideElement> {
  type: T['type'];
  /** Create a default instance for a given slot id */
  createDefault(slotId: string): T;
}

// Internal registry map — keyed by element type string
const registry = new Map<string, ElementRegistryEntry>();

export function registerElement<T extends SlideElement>(
  entry: ElementRegistryEntry<T>,
): void {
  registry.set(entry.type, entry as ElementRegistryEntry);
}

export function getElementEntry(
  type: string,
): ElementRegistryEntry | undefined {
  return registry.get(type);
}

// ─── Register built-in element types ─────────────────────────────────────────

import type { TextElement } from '@/types/domain';
import { randomId } from '@/lib/utils/id';

registerElement<TextElement>({
  type: 'text',
  createDefault(slotId) {
    return {
      id: randomId(),
      type: 'text',
      slot: slotId,
      content: '',
      style: { fontSize: 16, align: 'left' },
    };
  },
});
