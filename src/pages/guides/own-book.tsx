import { Card } from "@/components/ui/card";
import { OWN_BOOK } from "../../../api/_guides";
import { LINK } from "./guide-blocks";

export function OwnBook({ language }: { language: string }) {
  if (language !== OWN_BOOK.language) {
    return null;
  }
  const { label, title, text, link, href, freeLink, freeHref } = OWN_BOOK;
  return (
    <Card aria-label={label} className="mt-8 gap-2 p-5" role="complementary">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="font-semibold text-foreground text-lg">{title}</p>
      <p className="text-foreground">{text}</p>
      <p className="flex flex-wrap gap-x-6">
        {[
          [link, href],
          [freeLink, freeHref],
        ].map(([name, url]) => (
          <a
            className={`inline-flex min-h-11 items-center ${LINK}`}
            href={url}
            key={url}
            rel="noopener"
            target="_blank"
          >
            {name}
          </a>
        ))}
      </p>
    </Card>
  );
}
