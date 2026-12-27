import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

type DataNoteProps = {
  /** What the data are for, in one sentence. */
  children: ReactNode;
  /** Whoever sends the form also accepts the terms. */
  withTerms?: boolean;
  className?: string;
};

/**
 * Under a form that asks for personal data: what they are for and where to
 * read more. docs/legal-rules.md says which forms need it.
 */
export function DataNote({ children, withTerms, className }: DataNoteProps) {
  const { t } = useTranslation();
  const link = "font-medium underline underline-offset-2";
  return (
    <p
      className={cn("text-muted-foreground text-xs leading-5", className)}
      data-testid="data-note"
    >
      {children}{" "}
      {withTerms && (
        <>
          <Link className={link} to="/legal/terms-of-service">
            {t("footer.legal.terms")}
          </Link>
          {" · "}
        </>
      )}
      <Link className={link} to="/legal/privacy-policy">
        {t("footer.legal.privacy")}
      </Link>
    </p>
  );
}
