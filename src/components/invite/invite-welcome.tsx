import { useQuery } from "@tanstack/react-query";
import { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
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
    <Notice className="text-left" data-testid="invite-welcome">
      <div className="min-w-0">
        <p className="wrap-anywhere min-h-6 font-semibold">
          {!isLoading && (name ? t("from", { name }) : t("fromMember"))}
        </p>
        <p className="text-sm">{t("welcome")}</p>
      </div>
    </Notice>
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
