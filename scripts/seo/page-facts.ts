/** What search engines read from the HTML of a page, as the server sends it. */
export type PageFacts = {
  path: string;
  section: Section;
  status: number;
  title: string;
  description: string;
  canonical: string;
  indexable: boolean;
  words: number;
  /** The types of structured data, and BROKEN for what cannot be read. */
  structured_data: string[];
};
export type Section = "static" | "landing" | "jobs";
export const BROKEN = "broken";

const ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};
const ENTITY = /&(?:#(\d+)|#x([\da-f]+)|(amp|apos|gt|lt|nbsp|quot));/gi;
const JSON_LD =
  /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
const NOT_TEXT = /<(script|style|template|noscript)\b[\s\S]*?<\/\1\s*>/gi;
const MAIN = /<(article|main)\b[\s\S]*<\/\1\s*>/i;
const TAG = /<[^>]*>/g;
const TITLE = /<title[^>]*>([\s\S]*?)<\/title>/i;
const CLOSED = /\b(noindex|none)\b/i;
/** The limits of the columns in the database. */
const MOST = { title: 500, description: 1000, canonical: 1000 };

const decode = (text: string) =>
  text
    .replace(ENTITY, (_, decimal, hex, name) =>
      name
        ? ENTITIES[name.toLowerCase()]
        : String.fromCodePoint(decimal ? +decimal : Number.parseInt(hex, 16))
    )
    .replace(/\s+/g, " ")
    .trim();

function attribute(tag: string, name: string): string {
  const value = tag.match(new RegExp(`\\s${name}=("([^"]*)"|'([^']*)')`, "i"));
  return decode(value?.[2] ?? value?.[3] ?? "");
}

/** The value of the first tag of a kind that has, say, name="description". */
function valueIn(
  html: string,
  kind: "meta" | "link",
  key: string,
  named: string,
  value: string
): string {
  const tags = html.match(new RegExp(`<${kind}\\s[^>]*>`, "gi")) ?? [];
  const tag = tags.find((one) => attribute(one, key).toLowerCase() === named);
  return tag ? attribute(tag, value) : "";
}

function typesIn(json: string): string[] {
  try {
    const data = JSON.parse(json);
    const items = [data].flat().flatMap((one) => one?.["@graph"] ?? one);
    const types = items.flatMap((one) => one?.["@type"] ?? BROKEN);
    return types.length > 0 ? types.map(String) : [BROKEN];
  } catch {
    return [BROKEN];
  }
}

const segments = new Intl.Segmenter("en", { granularity: "word" });
/** Chinese, Japanese and Thai put no spaces between words. */
const countWords = (text: string) =>
  [...segments.segment(text)].filter(({ isWordLike }) => isWordLike).length;

export function readPage(
  page: { path: string; section: Section; status: number },
  html: string,
  robotsHeader = ""
): PageFacts {
  const body = html.replace(NOT_TEXT, " ");
  const robots = `${robotsHeader} ${valueIn(html, "meta", "name", "robots", "content")}`;
  return {
    ...page,
    title: decode(html.match(TITLE)?.[1] ?? "").slice(0, MOST.title),
    description: valueIn(html, "meta", "name", "description", "content").slice(
      0,
      MOST.description
    ),
    canonical: valueIn(html, "link", "rel", "canonical", "href").slice(
      0,
      MOST.canonical
    ),
    indexable: !CLOSED.test(robots),
    words: countWords(
      decode((body.match(MAIN)?.[0] ?? body).replace(TAG, " "))
    ),
    structured_data: [...html.matchAll(JSON_LD)].flatMap(([, json]) =>
      typesIn(json)
    ),
  };
}
