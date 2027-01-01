import type { LegalPart } from "@/settings/legal-texts";

/** The text of a legal page: headings, paragraphs and lists. */
export function LegalParts({ parts }: { parts: LegalPart[] }) {
  return parts.map(({ title, sub, text = [], items = [] }) => {
    const Heading = sub ? "h3" : "h2";
    return (
      <section
        className={sub ? "mt-5 max-w-3xl" : "mt-8 max-w-3xl first:mt-0"}
        key={title}
      >
        <Heading
          className={
            sub
              ? "font-semibold text-foreground text-lg"
              : "font-semibold text-foreground text-xl"
          }
        >
          {title}
        </Heading>
        {text.map((line) => (
          <p className="wrap-anywhere mt-2 text-muted-foreground" key={line}>
            {line}
          </p>
        ))}
        {items.length > 0 && (
          <ul className="mt-2 list-disc space-y-2 pl-5 text-muted-foreground">
            {items.map((item) =>
              typeof item === "string" ? (
                <li className="wrap-anywhere" key={item}>
                  {item}
                </li>
              ) : (
                <li className="wrap-anywhere" key={item.name}>
                  <strong className="font-medium text-foreground">
                    {item.name}:
                  </strong>{" "}
                  {item.text}
                </li>
              )
            )}
          </ul>
        )}
      </section>
    );
  });
}
