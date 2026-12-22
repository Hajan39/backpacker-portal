/**
 * A small list kept in localStorage. Storage can be blocked, full or hold junk,
 * so every access is guarded and the app carries on without it.
 */
export function createLocalList<T>(
  key: string,
  isItem: (value: unknown) => value is T
) {
  const listeners = new Set<() => void>();

  const readRaw = (): string => {
    try {
      return localStorage.getItem(key) ?? "[]";
    } catch {
      return "[]";
    }
  };

  const parse = (raw: string): T[] => {
    try {
      const value: unknown = JSON.parse(raw);
      return Array.isArray(value) ? value.filter(isItem) : [];
    } catch {
      return [];
    }
  };

  return {
    /** A string, so `useSyncExternalStore` can compare snapshots cheaply. */
    readRaw,
    parse,
    read: (): T[] => parse(readRaw()),
    write(items: T[]): void {
      try {
        localStorage.setItem(key, JSON.stringify(items));
      } catch {
        // Storage blocked: the change is lost when the page closes.
      }
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      // Another tab changed the list.
      window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
      };
    },
  };
}
