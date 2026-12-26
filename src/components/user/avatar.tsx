import { useState } from "react";
import { cn } from "@/lib/utils";

/** The photo of a member, or the first letter of the name. */
export function Avatar({
  name,
  photo,
  className,
}: {
  name: string;
  photo?: string | null;
  className?: string;
}) {
  const [broken, setBroken] = useState<string>();
  const shape = cn("size-11 shrink-0 rounded-full", className);
  return photo && photo !== broken ? (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: a photo that does not load gives way to the letter
    <img
      alt=""
      className={cn(shape, "bg-muted object-cover")}
      height={44}
      loading="lazy"
      onError={() => setBroken(photo)}
      src={photo}
      width={44}
    />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        shape,
        "flex items-center justify-center bg-primary-soft font-semibold text-primary"
      )}
    >
      {[...name.trim()][0]?.toUpperCase()}
    </span>
  );
}
