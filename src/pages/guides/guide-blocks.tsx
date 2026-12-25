import type { ReactNode } from "react";
import type { Block, SourceId } from "../../../api/_guides";

type Text = (english: string) => string;

export const LINK = "font-medium text-primary underline underline-offset-2";

// [label](href) with an https or site-relative href, or **bold**.
const INLINE = /\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]*)\)|\*\*([^*]+)\*\*/g;

export function Inline({ children }: { children: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of children.matchAll(INLINE)) {
    const [whole, label, href, bold] = match;
    out.push(children.slice(last, match.index));
    out.push(
      bold ? (
        <strong key={match.index}>{bold}</strong>
      ) : (
        <a
          className={LINK}
          href={href}
          key={match.index}
          {...(href.startsWith("/")
            ? {}
            : { rel: "noopener noreferrer", target: "_blank" })}
        >
          {label}
        </a>
      )
    );
    last = match.index + whole.length;
  }
  out.push(children.slice(last));
  return <>{out}</>;
}

export function Refs({
  src,
  order,
  label,
}: {
  src?: SourceId[];
  order: SourceId[];
  label: string;
}) {
  return src?.length ? (
    <sup className="ml-0.5 text-[0.7em]">
      {src.map((id) => {
        const n = order.indexOf(id) + 1;
        return (
          <a
            aria-label={`${label} ${n}`}
            className="px-0.5 text-primary underline"
            href={`#src-${n}`}
            key={id}
          >
            {n}
          </a>
        );
      })}
    </sup>
  ) : null;
}

export function GuideBlock({
  block,
  order,
  source,
  text,
}: {
  block: Block;
  order: SourceId[];
  source: string;
  text: Text;
}) {
  const refs = <Refs label={source} order={order} src={block.src} />;
  if (block.type === "p") {
    return (
      <p>
        <Inline>{text(block.text)}</Inline>
        {refs}
      </p>
    );
  }
  const note = block.src?.length ? (
    <p className="text-muted-foreground text-sm">
      {source} {refs}
    </p>
  ) : null;
  if (block.type === "table") {
    // On a phone every row becomes a card with the headings inside.
    return (
      <>
        <table className="block w-full border-collapse text-left sm:table">
          <thead className="sr-only sm:not-sr-only sm:table-header-group">
            <tr>
              {block.head.map((cell) => (
                <th
                  className="border border-border bg-primary-soft px-3 py-2 text-primary"
                  key={cell}
                  scope="col"
                >
                  {text(cell)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {block.rows.map((row) => (
              <tr
                className="mb-3 block overflow-hidden rounded-lg border border-border bg-card sm:table-row"
                key={row.join("|")}
              >
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th
                      className="block bg-muted px-3 py-2 align-top font-semibold sm:table-cell sm:border sm:border-border sm:bg-transparent"
                      key={block.head[i]}
                      scope="row"
                    >
                      <Inline>{text(cell)}</Inline>
                    </th>
                  ) : (
                    <td
                      className="block px-3 py-2 align-top sm:table-cell sm:border sm:border-border"
                      key={block.head[i]}
                    >
                      {row.length > 2 && (
                        <span
                          aria-hidden="true"
                          className="block text-muted-foreground text-xs sm:hidden"
                        >
                          {text(block.head[i])}
                        </span>
                      )}
                      <Inline>{text(cell)}</Inline>
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {note}
      </>
    );
  }
  const List = block.type;
  return (
    <>
      <List
        className={`space-y-1.5 pl-6 ${List === "ol" ? "list-decimal" : "list-disc"}`}
      >
        {block.items.map((item) => (
          <li key={item}>
            <Inline>{text(item)}</Inline>
          </li>
        ))}
      </List>
      {note}
    </>
  );
}
