import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { TOO_MANY_WRITES } from "@/settings/supabase";

/** Says why something was not sent when the database limits stopped it. */
export function WriteLimitNotice() {
  const { t } = useTranslation();
  useEffect(() => {
    const tell = () =>
      toast.warning(t("auth.errors.rateLimit"), {
        id: TOO_MANY_WRITES,
        duration: 10_000,
      });
    window.addEventListener(TOO_MANY_WRITES, tell);
    return () => window.removeEventListener(TOO_MANY_WRITES, tell);
  }, [t]);
  return null;
}
