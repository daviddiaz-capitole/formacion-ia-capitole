/**
 * Generates a short, collision-resistant random ID.
 * Format: timestamp-base36 + random-base36 suffix.
 */
export function randomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
