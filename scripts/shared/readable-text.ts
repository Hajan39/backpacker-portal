const MAX_LENGTH = 10_000;

const HTML = /<\/?[a-z][^>]*>/i;
const HIDDEN = /<(script|style)\b[\s\S]*?<\/\1\s*>/gi;
const SPACE = /\s+/g;
const ITEM = /<li\b[^>]*>/gi;
const BREAK = /<br\b[^>]*>/gi;
const BLOCK =
  /<\/?(?:p|div|ul|ol|h[1-6]|section|article|table|tr|blockquote|hr)\b[^>]*>/gi;
const TAG = /<\/?[a-z][^>]*>/gi;
/** Sources and our own limit may cut a text in the middle of a tag. */
const CUT_TAG = /<\/?(?:[a-z][^<>]*)?$/i;
const ENTITY = /&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi;
const NAMED: Record<string, string> = {
  amp: "&",
  apos: "'",
  bull: "•",
  copy: "©",
  euro: "€",
  gt: ">",
  hellip: "…",
  ldquo: "“",
  lsquo: "‘",
  lt: "<",
  mdash: "—",
  middot: "·",
  nbsp: " ",
  ndash: "–",
  pound: "£",
  quot: '"',
  rdquo: "”",
  reg: "®",
  rsquo: "’",
  trade: "™",
};
const LAST_CODE_POINT = 0x10_ff_ff;
/** First and further bytes of UTF-8, each read as a letter of its own. */
const MISREAD = /[\u00c2-\u00c5\u00e2-\u00f4][\u0080-\u00bf]+/g;

function repair(letters: string): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(letters, (letter) => letter.charCodeAt(0))
    );
  } catch {
    return letters;
  }
}

function character(
  entity: string,
  decimal?: string,
  hex?: string,
  name?: string
): string {
  if (name) {
    return NAMED[name.toLowerCase()] ?? entity;
  }
  const code = decimal ? Number(decimal) : Number.parseInt(hex ?? "", 16);
  return code > 0 && code <= LAST_CODE_POINT
    ? String.fromCodePoint(code)
    : entity;
}

/** Again until none is left: what remains around one may form another. */
function removeAll(text: string, pattern: RegExp): string {
  let before: string;
  let after = text;
  do {
    before = after;
    after = before.replace(pattern, "");
  } while (after !== before);
  return after;
}

function withoutTags(html: string): string {
  const lines = removeAll(html, HIDDEN)
    .replace(CUT_TAG, "")
    .replace(SPACE, " ")
    .replace(ITEM, "\n• ")
    .replace(BREAK, "\n")
    .replace(BLOCK, "\n\n");
  return removeAll(lines, TAG);
}

function tidy(text: string): string {
  return text
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/•\s+/g, "• ")
    .replace(/\n{2,}(?=• )/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function readOnce(raw: string): string {
  const text = raw.replace(MISREAD, repair);
  return HTML.test(text)
    ? tidy(withoutTags(text).replace(ENTITY, character))
    : text.replace(ENTITY, character);
}

/**
 * The text of an advert that came as HTML, with paragraphs and lists as lines,
 * which is how the site draws them. Ordinary text stays as it is. Repeated until
 * nothing changes: entities may hide further HTML, and the clean-up that runs
 * every night must find nothing more to do.
 */
export function readableText(raw: string): string {
  let before: string;
  let after = raw;
  do {
    before = after;
    after = readOnce(before);
  } while (after !== before);
  return after;
}

/** Marks a cut, so that the page offers the rest at the source. */
function cut(text: string): string {
  return `${text.slice(0, MAX_LENGTH - 1).trimEnd()}…`;
}

/** The description of an advert, as it came or as it was stored before. */
export function readableDescription(raw: string, stored = false): string {
  const text = readableText(raw);
  const lostItsEnd = stored && text !== raw && raw.length >= MAX_LENGTH;
  return text.length > MAX_LENGTH || lostItsEnd ? cut(text) : text;
}
