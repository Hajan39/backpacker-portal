import { useQuery } from "@tanstack/react-query";
import { Gift } from "lucide-react";
import { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  captureRefFromUrl,
  getInviterName,
  getStoredRef,
} from "@/services/referrals/referrals-service";

function Welcome({ code }: { code: string }) {
  const { t } = useTranslation("invite");
  const { data: name, isLoading } = useQuery({
    queryKey: ["inviter", code],
    queryFn: () => getInviterName(code),
    staleTime: Number.POSITIVE_INFINITY,
  });
  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-primary-line bg-primary-soft p-4 text-left text-foreground"
      data-testid="invite-welcome"
    >
      <Gift aria-hidden="true" className="size-6 shrink-0 text-primary" />
      <div className="min-w-0">
        <p className="wrap-anywhere min-h-6 font-semibold">
          {!isLoading && (name ? t("from", { name }) : t("fromMember"))}
        </p>
        <p className="text-sm">{t("welcome")}</p>
      </div>
    </div>
  );
}

/** For a guest who came through an invitation: from whom and what it brings. */
export function InviteWelcome() {
  const [code] = useState(() => {
    captureRefFromUrl();
    return getStoredRef();
  });
  return code ? (
    <Suspense fallback={null}>
      <Welcome code={code} />
    </Suspense>
  ) : null;
}
