import {
  createInitialDraft,
  draftReducer,
  parseStoredDraft,
  type Draft,
  type DraftAction,
} from "./draft";

export const DRAFT_STORAGE_KEY = "tokenwise:draft:v1";

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export interface DraftStore {
  getSnapshot(): Draft;
  subscribe(listener: () => void): () => void;
  dispatch(action: DraftAction): void;
  /** Re-read storage (e.g. after another tab changed the draft). */
  reload(): void;
}

/**
 * A tiny external store for the workload draft, shaped for useSyncExternalStore.
 * Every change is written to storage so the form survives reloads; corrupt or
 * outdated stored data is ignored rather than crashing the page.
 */
export function createDraftStore(storage: StorageLike | null, newId: () => string): DraftStore {
  const read = (): Draft => {
    let raw: string | null = null;
    try {
      raw = storage?.getItem(DRAFT_STORAGE_KEY) ?? null;
    } catch {
      // Storage can throw (privacy mode, disabled cookies); fall back to a fresh draft.
    }
    return parseStoredDraft(raw) ?? createInitialDraft(newId);
  };

  let state = read();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch(action) {
      const next = draftReducer(state, action);
      if (next === state) return;
      state = next;
      try {
        storage?.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Quota exceeded or storage disabled: keep working in memory.
      }
      emit();
    },
    reload() {
      state = read();
      emit();
    },
  };
}
