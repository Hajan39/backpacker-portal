import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { REFUSED_BY_ADMINS, TOO_MANY_WRITES } from "@/settings/supabase";

/** Says why something was not sent when the database refused it. */
export function WriteLimitNotice() {
  const { t } = useTranslation();
  useEffect(() => {
    const tell = () =>
      toast.warning(t("auth.errors.rateLimit"), {
        id: TOO_MANY_WRITES,
        duration: 10_000,
      });
    const tellWhy = (event: Event) =>
      toast.warning(
        (event as CustomEvent<string>).detail === "account_blocked"
          ? t("blockedAccount.forever")
          : t("blockedAccount.hidden"),
        { id: REFUSED_BY_ADMINS, duration: 10_000 }
      );
    window.addEventListener(TOO_MANY_WRITES, tell);
    window.addEventListener(REFUSED_BY_ADMINS, tellWhy);
    return () => {
      window.removeEventListener(TOO_MANY_WRITES, tell);
      window.removeEventListener(REFUSED_BY_ADMINS, tellWhy);
    };
  }, [t]);
  return null;
}
