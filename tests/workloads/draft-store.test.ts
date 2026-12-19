import { describe, expect, it, vi } from "vitest";
import { createDraftStore, DRAFT_STORAGE_KEY } from "@/features/workloads/draft-store";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  };
}

let counter = 0;
const newId = () => `id-${++counter}`;

describe("createDraftStore", () => {
  it("persists every change and restores it in a new store (simulated reload)", () => {
    const storage = memoryStorage();
    const first = createDraftStore(storage, newId);
    const id = first.getSnapshot().lines[0].id;
    first.dispatch({ type: "update", id, field: "requestsPerMonth", value: "40k" });

    const afterReload = createDraftStore(storage, newId);
    expect(afterReload.getSnapshot().lines[0]).toMatchObject({ id, requestsPerMonth: "40k" });
  });

  it("ignores corrupt or schema-invalid stored data and starts fresh", () => {
    for (const bad of ["{not json", JSON.stringify({ version: 99, lines: [] })]) {
      const store = createDraftStore(memoryStorage({ [DRAFT_STORAGE_KEY]: bad }), newId);
      expect(store.getSnapshot().lines).toHaveLength(1);
      expect(store.getSnapshot().lines[0].requestsPerMonth).toBe("");
    }
  });

  it("keeps working in memory when storage throws", () => {
    const throwing = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    const store = createDraftStore(throwing, newId);
    store.dispatch({ type: "add", id: "new" });
    expect(store.getSnapshot().lines).toHaveLength(2);
  });

  it("notifies subscribers on change but not on no-op actions", () => {
    const store = createDraftStore(memoryStorage(), newId);
    const listener = vi.fn();
    store.subscribe(listener);
    const only = store.getSnapshot().lines[0].id;
    store.dispatch({ type: "remove", id: only }); // no-op: last line
    expect(listener).not.toHaveBeenCalled();
    store.dispatch({ type: "add", id: "x" });
    expect(listener).toHaveBeenCalledOnce();
  });
});
