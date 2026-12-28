import { useEffect, useState } from "react";

const PREFIX = "draft:";
const keyOf = (name: string, userId: string) => `${PREFIX}${name}:${userId}`;

function read<T>(key: string): Partial<T> | undefined {
  try {
    const kept = sessionStorage.getItem(key);
    return kept ? (JSON.parse(kept) as Partial<T>) : undefined;
  } catch {
    // No storage, or something unreadable: the form starts empty.
    return;
  }
}

/** Keeps what was typed in this tab. */
export function saveDraft(name: string, userId: string, values: unknown) {
  try {
    sessionStorage.setItem(keyOf(name, userId), JSON.stringify(values));
  } catch {
    // Without storage the form works as before.
  }
}

/** After the thing is saved, or given up. */
export function clearDraft(name: string, userId: string) {
  try {
    sessionStorage.removeItem(keyOf(name, userId));
  } catch {
    // Nothing is stored where nothing can be.
  }
}

/** The next person at this computer must not see what this one wrote. */
export function clearAllDrafts() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(PREFIX)) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Nothing is stored where nothing can be.
  }
}

type FormStore<T> = {
  state: { values: T };
  subscribe: (listener: () => void) => { unsubscribe: () => void };
};

/** What was written in this tab before the page was loaded again. */
export const useDraft = <T>(name?: string, userId?: string) =>
  useState(() =>
    name && userId ? read<T>(keyOf(name, userId)) : undefined
  )[0];

/** Keeps the values of a form in this tab. Phones drop a page in the background. */
export function useKeepDraft<T>(
  store: FormStore<T>,
  name?: string,
  userId?: string
) {
  useEffect(() => {
    if (!(name && userId)) {
      return;
    }
    // The store also reports a submission. That must not bring back a draft
    // that was just cleared.
    let kept = store.state.values;
    const { unsubscribe } = store.subscribe(() => {
      const { values } = store.state;
      if (values === kept) {
        return;
      }
      kept = values;
      saveDraft(name, userId, values);
    });
    return unsubscribe;
  }, [store, name, userId]);
}
