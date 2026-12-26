import { Link } from "@tanstack/react-router";
import { Gift } from "lucide-react";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";

function Nudge() {
  const { t } = useTranslation("invite");
  return (
    <Link
      className="mt-6 flex min-h-11 items-center gap-3 rounded-xl border border-primary-line bg-primary-soft p-4 text-foreground text-sm hover:border-primary"
      to="/me/invite"
    >
      <Gift aria-hidden="true" className="size-5 shrink-0 text-primary" />
      {t("nudge")}
    </Link>
  );
}

/** For moments when something went well: a sale, a job, a plan. */
export const InviteNudge = () => (
  <Suspense fallback={null}>
    <Nudge />
  </Suspense>
);
