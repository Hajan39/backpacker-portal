import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { useUser } from "@/contexts/user/user-context";
import { getMyBlock } from "@/services/user/account-service";

/** Why a blocked member cannot write. The database refuses, not this. */
export function BlockedNotice() {
  const { t, i18n } = useTranslation();
  const { currentUser } = useAuth();
  const { profile } = useUser();
  const { data: block } = useQuery({
    queryKey: ["my-block", currentUser?.id],
    queryFn: () => getMyBlock(currentUser?.id ?? ""),
    // The block of a deleted account moves to the new one with its profile. An
    // earlier answer would say "not blocked" and be kept.
    enabled: Boolean(currentUser && profile),
    staleTime: 5 * 60 * 1000,
  });
  if (!(currentUser && block)) {
    return null;
  }
  return (
    <aside
      className="border-danger border-b bg-danger-soft px-4 py-3 text-danger"
      data-testid="blocked-notice"
    >
      <div className="mx-auto flex max-w-5xl gap-3">
        <Ban aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div className="wrap-anywhere min-w-0 text-sm">
          <p className="font-semibold">
            {block.until
              ? t("blockedAccount.until", {
                  date: new Date(block.until).toLocaleDateString(
                    i18n.resolvedLanguage,
                    { dateStyle: "long" }
                  ),
                })
              : t("blockedAccount.forever")}{" "}
            {t("blockedAccount.reason", { reason: block.reason })}
          </p>
          <p>{t("blockedAccount.what")}</p>
          <Link
            className="inline-flex min-h-11 items-center font-medium underline underline-offset-2"
            to="/info/contact"
          >
            {t("blockedAccount.contact")}
          </Link>
        </div>
      </div>
    </aside>
  );
}
