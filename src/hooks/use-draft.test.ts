import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import {
  clearAllDrafts,
  clearDraft,
  useDraft,
  useKeepDraft,
} from "./use-draft";

type Values = { title: string };

function fakeStore(title = "") {
  const listeners = new Set<() => void>();
  const store = {
    state: { values: { title }, isSubmitted: false },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return { unsubscribe: () => listeners.delete(listener) };
    },
  };
  const set = (next: Partial<typeof store.state>) =>
    act(() => {
      store.state = { ...store.state, ...next };
      for (const listener of listeners) {
        listener();
      }
    });
  return { store, set };
}
const kept = (name: string, userId?: string) =>
  renderHook(() => useDraft<Values>(name, userId)).result.current;

beforeEach(() => sessionStorage.clear());

it("gives back what was written, to the same member and form only", () => {
  const { store, set } = fakeStore();
  renderHook(() => useKeepDraft(store, "job", "ann"));
  set({ values: { title: "Fruit picker" } });

  expect(kept("job", "ann")).toEqual({ title: "Fruit picker" });
  expect(kept("job", "bob")).toBeUndefined();
  expect(kept("listing", "ann")).toBeUndefined();
  expect(kept("job")).toBeUndefined();
});

it("does not bring back a saved advert when the form reports the end", () => {
  const { store, set } = fakeStore();
  renderHook(() => useKeepDraft(store, "job", "ann"));
  set({ values: { title: "Fruit picker" } });
  // A refusal leaves the draft alone.
  set({ isSubmitted: false });
  expect(kept("job", "ann")).toEqual({ title: "Fruit picker" });

  clearDraft("job", "ann");
  set({ isSubmitted: true });
  expect(kept("job", "ann")).toBeUndefined();
});

it("keeps nothing without a name, as when an advert is edited", () => {
  const { store, set } = fakeStore();
  renderHook(() => useKeepDraft(store, undefined, "ann"));
  set({ values: { title: "Changed" } });
  expect(sessionStorage).toHaveLength(0);
});

it("forgets every draft at sign-out, and only drafts", () => {
  sessionStorage.setItem("draft:job:ann", "{}");
  sessionStorage.setItem("draft:listing:ann", "{}");
  sessionStorage.setItem("auth-next-path", "/me");
  clearAllDrafts();
  expect(Object.keys(sessionStorage)).toEqual(["auth-next-path"]);
});

it("starts empty when what is stored cannot be read", () => {
  sessionStorage.setItem("draft:job:ann", "{half");
  expect(kept("job", "ann")).toBeUndefined();
});
