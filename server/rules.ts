import vercel from "../vercel.json";

/**
 * vercel.json stays the one place for addresses and headers, wherever the site
 * runs. This reads the part of its format that the file uses. Anything else
 * stops the start, so that a new kind of rule is not skipped in silence.
 */
type Rule = { source: string; missing?: { type: string; key: string }[] };
type Header = { key: string; value: string };
type Compiled<T> = T & { pattern: RegExp; names: string[] };

const KNOWN = new Set([
  "source",
  "destination",
  "permanent",
  "headers",
  "missing",
]);
const PARAM = /:(\w+)(\([^)]*\))?/g;
const LEADING_SLASHES = /^[/\\]+/;
const TRAILING_SLASHES = /\/+$/;

export function compile<T extends Rule>(rule: T): Compiled<T> {
  const unknown = Object.keys(rule).find((key) => !KNOWN.has(key));
  if (unknown || rule.missing?.some(({ type }) => type !== "query")) {
    throw new Error(`Unknown rule in vercel.json: ${JSON.stringify(rule)}`);
  }
  const names: string[] = [];
  const pattern = rule.source
    .replaceAll(".", "\\.")
    .replaceAll("(\\.*)", "(?:.*)")
    .replace(PARAM, (_all, name: string, values?: string) => {
      names.push(name);
      return values ?? "([^/]+)";
    });
  return { ...rule, names, pattern: new RegExp(`^${pattern}$`) };
}

const headers = vercel.headers.map((rule) => compile(rule));
const redirects = vercel.redirects.map((rule) => compile(rule));
const rewrites = vercel.rewrites.map((rule) => compile(rule));

/** The headers of vercel.json for an address. A later rule wins. */
export function headersFor(path: string): Headers {
  const result = new Headers();
  for (const rule of headers) {
    if (rule.pattern.test(path)) {
      for (const { key, value } of rule.headers as Header[]) {
        result.set(key, value);
      }
    }
  }
  return result;
}

/** Where an address moved to, always on this site. */
export function redirectFor({ pathname, search }: URL): string | null {
  // "//elsewhere.test/" would otherwise lead to another site.
  const path = `/${pathname.replace(LEADING_SLASHES, "").replace(TRAILING_SLASHES, "")}`;
  const rule = redirects.find(({ pattern }) => pattern.test(path));
  if (rule) {
    return rule.destination;
  }
  return path === pathname ? null : path + search;
}

/** The first rewrite that fits, with its values filled in. */
export function rewriteFor(url: URL): URL | null {
  for (const { pattern, names, missing, destination } of rewrites) {
    const match = url.pathname.match(pattern);
    if (match && !missing?.some(({ key }) => url.searchParams.has(key))) {
      const target = new URL(destination, url.origin);
      const values = Object.fromEntries(
        names.map((name, i) => [`:${name}`, decode(match[i + 1])])
      );
      const query = new URLSearchParams(url.searchParams);
      for (const [key] of target.searchParams) {
        query.delete(key);
      }
      // What the rule says wins over what the visitor added.
      for (const [key, value] of target.searchParams) {
        query.append(key, values[value] ?? value);
      }
      target.search = query.toString();
      return target;
    }
  }
  return null;
}

export function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
