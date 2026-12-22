// Characters with a meaning in PostgREST filter syntax. Stripped from free
// text so a search like "cook, barista (casual)" cannot break the query.
const FILTER_SYNTAX_CHARS = /[,()"\\%*]/g;

/** Make free text safe to embed in a PostgREST `ilike` / `or()` filter. */
export function cleanSearchTerm(value: string): string {
  return value.replace(FILTER_SYNTAX_CHARS, " ").trim();
}
