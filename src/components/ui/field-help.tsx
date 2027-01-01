import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

function HelpText({ topic }: { topic: string }) {
  const { t } = useTranslation("help");
  return t(topic);
}

/**
 * The question mark at the end of a label: what to fill in, in a sentence from
 * `help.json`. The texts load with the first one that is opened. Every mark is
 * called "Help" and described by its label: a name with the label in it would
 * make two things with the name of the field.
 */
export function FieldHelp({
  labelId,
  className,
  ...help
}: (
  | {
      /** A key of `help.json`. */
      topic: string;
    }
  | {
      /** The sentence itself, for the administration, which is in Czech only. */
      text: string;
    }
) & {
  labelId?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <Popover>
      <PopoverTrigger
        aria-describedby={labelId}
        aria-label={t("common.fieldHelp")}
        className={cn(
          "relative inline-flex size-6 shrink-0 touch-manipulation items-center justify-center rounded-full border border-input font-medium text-muted-foreground text-xs leading-none outline-none transition-colors after:absolute after:-inset-2.5 hover:border-primary hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:border-primary data-[state=open]:bg-primary data-[state=open]:text-primary-foreground",
          className
        )}
        type="button"
      >
        ?
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-auto max-w-72 px-3 py-2 text-sm leading-5"
      >
        {"text" in help ? (
          help.text
        ) : (
          <Suspense fallback="…">
            <HelpText topic={help.topic} />
          </Suspense>
        )}
      </PopoverContent>
    </Popover>
  );
}
