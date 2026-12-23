import { Flag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CONTACT_CONFIG } from "@/settings/contact-config";

/** Tells us about a listing or a member that breaks the rules. */
export function ReportLink({ path }: { path: string }) {
  const { t } = useTranslation();
  const label = t("common.report", "Report a problem");
  return (
    <a
      className="inline-flex min-h-11 items-center gap-1.5 text-gray-600 text-sm underline underline-offset-2"
      href={`mailto:${CONTACT_CONFIG.email.general}?subject=${encodeURIComponent(
        `${label}: ${window.location.origin}${path}`
      )}`}
    >
      <Flag aria-hidden className="size-4" />
      {label}
    </a>
  );
}
