import { Link, type LinkProps } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/**
 * Above something of one's own: what follows is what the others see. Nobody
 * else is shown this, so render it only for the owner.
 */
export function OwnerBar({
  visible,
  children,
}: {
  /** False when it is not on the site just now. */
  visible: boolean;
  /** What only the owner may do with it. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const Icon = visible ? Eye : EyeOff;
  return (
    <Card
      className="mb-4 flex-row flex-wrap items-center justify-between gap-3 border-primary-line p-3 sm:p-4"
      data-testid="owner-bar"
    >
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-2">
        <Icon
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-primary"
        />
        <p className="text-foreground text-sm">
          <span className="font-semibold">{t("owner.yours")}</span>{" "}
          {t(visible ? "owner.asOthers" : "owner.hidden")}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 empty:hidden">{children}</div>
    </Card>
  );
}

/** Buttons for the others, which the owner sees but cannot use. */
export function OthersOnly({
  preview,
  children,
}: {
  preview: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset className="contents" disabled={preview}>
      {children}
    </fieldset>
  );
}

/** From the page where something is changed to how it looks. */
export function ViewAsOthers({ to, params }: Pick<LinkProps, "to" | "params">) {
  const { t } = useTranslation();
  return (
    <Button asChild variant="outline">
      <Link params={params} to={to}>
        <Eye aria-hidden="true" className="mr-2 size-4" />
        {t("owner.view")}
      </Link>
    </Button>
  );
}
