import { useQuery } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  checkedEmployers,
  jobCheckedSince,
} from "@/services/employers/employer-checks-service";

const STALE_MS = 5 * 60 * 1000;

function Mark({ since }: { since: string }) {
  // Never suspends: the page must not wait for this.
  const { t, i18n, ready } = useTranslation("employers", {
    useSuspense: false,
  });
  if (!ready) {
    return null;
  }
  return (
    <details className="mt-2 text-sm" data-testid="checked-employer">
      <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-medium text-green-800">
        <BadgeCheck aria-hidden className="size-5 shrink-0" />
        {t("check.badge")}
      </summary>
      <p className="max-w-prose text-slate-700">
        {t("check.badgeText", {
          date: new Date(`${since}T12:00:00`).toLocaleDateString(i18n.language),
        })}
      </p>
    </details>
  );
}

/** Only when the member who wrote this advert was checked for this business. */
export function CheckedJobMark({ jobId }: { jobId: string }) {
  const { data } = useQuery({
    queryKey: ["job-checked", jobId],
    queryFn: () => jobCheckedSince(jobId),
    retry: false,
    staleTime: STALE_MS,
  });
  return data ? <Mark since={data} /> : null;
}

export function CheckedEmployerMark({ slug }: { slug: string }) {
  const { data } = useQuery({
    queryKey: ["checked-employers"],
    queryFn: checkedEmployers,
    retry: false,
    staleTime: STALE_MS,
  });
  const since = data?.[slug];
  return since ? <Mark since={since} /> : null;
}
