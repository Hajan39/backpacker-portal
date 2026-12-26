import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/** Says that the place is promoted: paid for or earned by inviting friends. Without it the card must not be gold. */
export function TopBadge({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 font-semibold text-gold-foreground text-xs shadow-sm",
        className
      )}
    >
      <Star aria-hidden="true" className="size-3.5 fill-current" />
      TOP
      <span className="sr-only"> · {t("listings.card.featured")}</span>
    </span>
  );
}
