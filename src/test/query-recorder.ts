/**
 * A stand-in for a Supabase query: records what was asked for and answers with
 * `results` in turn (the last one repeats). Tests check the recorded calls, so
 * a filter that is no longer sent makes them fail.
 */
export function recordQueries(...results: Record<string, unknown>[]) {
  const calls: unknown[][] = [];
  let next = 0;
  const from = (table: string) => {
    calls.push(["from", table]);
    const result = results[Math.min(next++, results.length - 1)];
    // biome-ignore lint/suspicious/noExplicitAny: answers to any method
    const query: any = new Proxy(
      {},
      {
        get: (_target, name: string) =>
          name === "then"
            ? (resolve: (value: unknown) => void) => resolve(result)
            : (...args: unknown[]) => {
                calls.push([name, ...args]);
                return query;
              },
      }
    );
    return query;
  };
  return { from, calls };
}
