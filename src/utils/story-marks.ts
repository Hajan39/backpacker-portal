/** Changes a text the way the buttons above it say, with the marks story-text.tsx reads. */
export type Edited = { text: string; start: number; end: number };

export const HEADING = "## ";
export const ITEM = "- ";
const ANY_MARK = /^(## |- )/;
const LIST_ITEM = /^\s*- (.*)$/;
const SPACE = /\s/;
const ADDRESS = /^(www\.|[\w-]+(\.[\w-]+)+(\/|$))\S*$/;

/** Puts the mark before every chosen line, or takes it off when all have it. */
export function toggleMark(
  { text, start, end }: Edited,
  mark: typeof HEADING | typeof ITEM
): Edited {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const next = text.indexOf("\n", end);
  const to = next === -1 ? text.length : next;
  const lines = text.slice(from, to).split("\n");
  const marked = lines.every((line) => line.startsWith(mark));
  const changed = lines
    .map((line) =>
      marked ? line.slice(mark.length) : mark + line.replace(ANY_MARK, "")
    )
    .join("\n");
  const after = from + changed.length;
  return {
    text: text.slice(0, from) + changed + text.slice(to),
    // One line keeps the cursor at its end, more lines stay chosen.
    start: lines.length > 1 ? from : after,
    end: after,
  };
}

/** Starts an address at the cursor, or completes the chosen one. */
export function addLink({ text, start, end }: Edited): Edited {
  const chosen = text.slice(start, end);
  const kept = ADDRESS.test(chosen);
  const at = kept ? start : end;
  const space = at > 0 && !SPACE.test(text[at - 1]) ? " " : "";
  const added = `${space}https://${kept ? chosen : ""}`;
  const cursor = at + added.length;
  return {
    text: text.slice(0, at) + added + text.slice(end),
    start: cursor,
    end: cursor,
  };
}

/** Enter in a list starts the next item, and in an empty item ends the list. */
export function nextItem({ text, start, end }: Edited): Edited | null {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const item = text.slice(from, start).match(LIST_ITEM);
  if (start !== end || !item) {
    return null;
  }
  if (!item[1].trim()) {
    return {
      text: text.slice(0, from) + text.slice(end),
      start: from,
      end: from,
    };
  }
  const added = `\n${ITEM}`;
  const cursor = start + added.length;
  return {
    text: text.slice(0, start) + added + text.slice(end),
    start: cursor,
    end: cursor,
  };
}
