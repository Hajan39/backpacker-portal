import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { PhoneAppButton } from "@/components/common/phone-app";
import { requestAuth } from "@/components/layout/auth-events";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  MAX_NAME,
  type WatchCriteria,
} from "@/services/watches/watch-criteria";
import { useDescribeWatch } from "@/services/watches/watch-summary";
import {
  createWatch,
  type WatchError,
} from "@/services/watches/watches-service";

type WatchButtonProps = {
  /** Null when the page is not filtered. */
  criteria: WatchCriteria | null;
  /** Some filter of the page is not part of the saved search. */
  leftOut?: boolean;
};

function Offer({ criteria, leftOut }: WatchButtonProps) {
  const { t } = useTranslation("watches");
  const describe = useDescribeWatch();
  const { currentUser, isSessionReady } = useAuth();
  const queryClient = useQueryClient();
  const key = JSON.stringify(criteria);
  const create = useMutation({
    mutationFn: async (_key: string) => {
      if (currentUser && criteria) {
        await createWatch(
          currentUser.id,
          criteria,
          describe(criteria).slice(0, MAX_NAME).trim()
        );
      }
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["listing-watches"] }),
  });

  if (!criteria) {
    return null;
  }
  // The answer belongs to the filters it was given for.
  const current = create.variables === key;
  const reason =
    current && create.error
      ? ((create.error as WatchError).reason ?? "failed")
      : null;
  const done = current && (create.isSuccess || reason === "duplicate");

  return (
    <div className="mb-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          className="h-auto whitespace-normal py-2"
          disabled={!isSessionReady || create.isPending || done}
          onClick={() => (currentUser ? create.mutate(key) : requestAuth())}
          type="button"
          variant="outline"
        >
          <Bell aria-hidden className="mr-2 size-4 shrink-0" />
          {t("button.create")}
        </Button>
        <p className="min-w-0 break-words text-muted-foreground text-sm">
          {describe(criteria)}
          {leftOut && <span className="block">{t("button.leftOut")}</span>}
        </p>
      </div>
      <p aria-live="polite" className="text-sm">
        {done && (
          <span className="mt-2 flex flex-wrap items-center gap-x-3 text-success">
            {reason ? t("error.duplicate") : t("button.created")}
            <Link
              className="inline-flex min-h-11 items-center text-primary underline"
              to="/me/watches"
            >
              {t("button.manage")}
            </Link>
          </span>
        )}
        {done && <PhoneAppButton className="mt-1" />}
        {reason && reason !== "duplicate" && (
          <span className="mt-2 flex flex-wrap items-center gap-x-3 text-danger">
            {t(`error.${reason}`)}
            {reason === "limit" && (
              <Link
                className="inline-flex min-h-11 items-center text-primary underline"
                to="/me/watches"
              >
                {t("button.manage")}
              </Link>
            )}
          </span>
        )}
      </p>
    </div>
  );
}

/** "Tell me about new ones": saves the current filters as a search. */
export function WatchButton(props: WatchButtonProps) {
  // Its texts load on their own; the list must not wait for them.
  return (
    <Suspense fallback={null}>
      <Offer {...props} />
    </Suspense>
  );
}
