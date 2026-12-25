import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isTruncated, textBlocks } from "@/utils/job-format";

type Props = {
  text: string;
  /** The original posting, when there is one. */
  url?: string | null;
  onOpenOriginal?: () => void;
};

export function JobDescription({ text, url, onOpenOriginal }: Props) {
  const { t } = useTranslation();
  const blocks = textBlocks(text);

  if (blocks.length === 0) {
    return (
      <p className="text-muted-foreground">
        {t("jobs.description.empty", "No description was provided.")}
      </p>
    );
  }

  return (
    <div className="space-y-4 break-words text-foreground leading-relaxed">
      {blocks.map((block, index) =>
        block.type === "list" ? (
          <ul
            className="list-disc space-y-1 pl-5"
            // biome-ignore lint/suspicious/noArrayIndexKey: static text
            key={index}
          >
            {block.items.map((item, itemIndex) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static text
              <li key={itemIndex}>{item}</li>
            ))}
          </ul>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: static text
          <p className="whitespace-pre-line" key={index}>
            {block.text}
          </p>
        )
      )}
      {url && isTruncated(text) && (
        <p>
          <a
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline underline-offset-2"
            href={url}
            onClick={onOpenOriginal}
            rel="noopener nofollow"
            target="_blank"
          >
            {t(
              "jobs.description.full",
              "Full description on the original posting"
            )}
            <ExternalLink aria-hidden="true" className="size-4" />
          </a>
        </p>
      )}
    </div>
  );
}
