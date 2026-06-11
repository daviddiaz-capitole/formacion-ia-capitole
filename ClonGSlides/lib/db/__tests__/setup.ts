/**
 * Patches the global environment with fake-indexeddb before any Dexie test runs.
 * Import this at the top of each Dexie test file.
 */
import 'fake-indexeddb/auto';
