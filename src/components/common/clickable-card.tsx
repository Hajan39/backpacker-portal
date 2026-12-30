import { ChevronRight } from "lucide-react";

/**
 * A card that leads somewhere opens wherever it is clicked. The one link in its
 * heading covers it, so a screen reader hears one link with a short name. Any
 * other control in the card needs `relative z-10` to stay above the link.
 */
export const clickableCardClass =
  "relative transition hover:border-primary-line hover:shadow-md";

export const cardLinkClass =
  "after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset";

/** Says without a pointer that the card opens. */
export function CardArrow() {
  return (
    <ChevronRight
      aria-hidden="true"
      className="size-5 shrink-0 text-muted-foreground"
    />
  );
}
