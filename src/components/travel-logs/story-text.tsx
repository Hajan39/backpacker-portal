import type { ReactNode } from "react";

const URL_PATTERN = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/;

/** Addresses become links that pass no reputation: anybody can write here. */
const withLinks = (text: string): ReactNode[] =>
  text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a
        className="text-primary underline underline-offset-2"
        href={part}
        // biome-ignore lint/suspicious/noArrayIndexKey: parts of one fixed text
        key={index}
        rel="ugc nofollow noopener"
        target="_blank"
      >
        {part}
      </a>
    ) : (
      part
    )
  );

type Block = { kind: "heading" | "list" | "text"; lines: string[] };

/** "## " starts a heading, "- " a list, an empty line a paragraph. */
export function storyBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let open: Block | undefined;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      open = undefined;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push({ kind: "heading", lines: [line.slice(3).trim()] });
      open = undefined;
      continue;
    }
    const kind = line.startsWith("- ") ? "list" : "text";
    if (open?.kind !== kind) {
      open = { kind, lines: [] };
      blocks.push(open);
    }
    open.lines.push(kind === "list" ? line.slice(2).trim() : line);
  }
  return blocks;
}

/** What a member wrote. Never HTML: React escapes every piece. */
export function StoryText({ text, lang }: { text: string; lang?: string }) {
  return (
    <div className="wrap-anywhere space-y-4 text-foreground" lang={lang}>
      {storyBlocks(text).map(({ kind, lines }, index) => {
        const key = `${index}-${kind}`;
        if (kind === "heading") {
          return (
            <h2 className="pt-2 font-semibold text-xl" key={key}>
              {lines[0]}
            </h2>
          );
        }
        if (kind === "list") {
          return (
            <ul className="list-disc space-y-1 pl-5" key={key}>
              {lines.map((line, item) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: lines of one fixed text
                <li key={item}>{withLinks(line)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p className="whitespace-pre-line leading-relaxed" key={key}>
            {withLinks(lines.join("\n"))}
          </p>
        );
      })}
    </div>
  );
}
