import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { SafetyNote } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { formatDay, formatMoney } from "@/pages/tools/format";
import { sharedTrip } from "@/services/travel/trip-service";

/** What somebody without an account sees behind a read-only link. */
const SharedTripPage: React.FC = () => {
  const { t, i18n } = useTranslation("trips");
  const { t: tr } = useTranslation();
  const locale = i18n.resolvedLanguage;
  const secret = useLocation({ select: ({ hash }) => hash });
  const {
    data: trip,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["shared-trip", secret],
    queryFn: () => sharedTrip(secret),
    // Ended means ended, also in a page that was open before.
    gcTime: 0,
    staleTime: 0,
  });
  const title = trip?.title ?? t("shared");
  const day = (value: string) => formatDay(value.slice(0, 10), locale);
  const dates = [trip?.start_date, trip?.end_date].flatMap((date) =>
    date ? day(date) : []
  );

  return (
    <PageLayout maxWidth="lg" title={title}>
      <SEOHead description={t("shared")} noIndex title={t("shared")} />
      {isPending && <p>{tr("common.loading")}</p>}
      {isError && (
        <div role="alert">
          <p className="mb-3 text-danger">{t("failed")}</p>
          <Button onClick={() => void refetch()} variant="outline">
            {tr("common.retry")}
          </Button>
        </div>
      )}
      {trip === null && <p className="text-foreground">{t("ended")}</p>}
      {trip && (
        <div className="space-y-6">
          <p className="text-foreground">
            {t("sharedBy", { name: trip.by })}{" "}
            {t("changedOn", { date: day(trip.changed_at) })}{" "}
            {t("worksUntil", { date: day(trip.expires_at) })}
          </p>
          <SafetyNote>{t("noWatch")}</SafetyNote>
          <p className="wrap-anywhere font-medium text-foreground">
            {[(trip.destinations ?? []).join(" → "), dates.join(" – ")]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {trip.notes && (
            <p className="wrap-anywhere whitespace-pre-line text-foreground">
              {trip.notes}
            </p>
          )}
          {trip.budget && (
            <section
              className="space-y-3 rounded-xl border border-border bg-card p-4"
              data-testid="shared-budget"
            >
              <h2 className="font-semibold text-foreground">
                {t("finance.title")}
              </h2>
              <dl className="space-y-1 text-sm">
                {trip.budget.estimated_total !== null && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt>{t("finance.estimatedTotal")}</dt>
                    <dd className="font-medium">
                      {formatMoney(
                        Number(trip.budget.estimated_total),
                        trip.budget.currency,
                        locale
                      )}
                    </dd>
                  </div>
                )}
                {trip.budget.estimated_per_person !== null && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt>{t("finance.perPerson")}</dt>
                    <dd className="font-medium">
                      {formatMoney(
                        Number(trip.budget.estimated_per_person),
                        trip.budget.currency,
                        locale
                      )}
                    </dd>
                  </div>
                )}
                {trip.budget.deposit_amount !== null && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt>{t("finance.depositAmount")}</dt>
                    <dd>
                      {formatMoney(
                        Number(trip.budget.deposit_amount),
                        trip.budget.currency,
                        locale
                      )}
                      {trip.budget.deposit_due
                        ? ` · ${day(trip.budget.deposit_due)}`
                        : ""}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="text-muted-foreground text-sm">
                {t(`finance.split.${trip.budget.split_method}`)}
              </p>
              {trip.budget.shared_costs && (
                <div>
                  <h3 className="font-medium text-sm">
                    {t("finance.sharedCosts")}
                  </h3>
                  <p className="whitespace-pre-line text-foreground text-sm">
                    {trip.budget.shared_costs}
                  </p>
                </div>
              )}
              {trip.budget.individual_costs && (
                <div>
                  <h3 className="font-medium text-sm">
                    {t("finance.individualCosts")}
                  </h3>
                  <p className="whitespace-pre-line text-foreground text-sm">
                    {trip.budget.individual_costs}
                  </p>
                </div>
              )}
              {trip.budget.public_note && (
                <p className="whitespace-pre-line text-foreground text-sm">
                  {trip.budget.public_note}
                </p>
              )}
              <p className="text-muted-foreground text-xs">
                {t("finance.estimateDisclaimer")}
              </p>
            </section>
          )}
          <ol className="space-y-3">
            {trip.stops.map((stop, index) => (
              <li
                className="wrap-anywhere rounded-xl border border-border bg-card p-4"
                data-testid="shared-stop"
                // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list without ids.
                key={index}
              >
                <h2 className="font-medium text-foreground">{stop.title}</h2>
                <p className="text-muted-foreground text-sm">
                  {[stop.day && day(stop.day), stop.place]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {stop.note && (
                  <p className="whitespace-pre-line text-foreground text-sm">
                    {stop.note}
                  </p>
                )}
              </li>
            ))}
          </ol>
          <Link
            className="inline-flex min-h-11 items-center font-medium text-primary underline"
            to="/safety"
          >
            {t("safety")}
          </Link>
        </div>
      )}
    </PageLayout>
  );
};

export default SharedTripPage;
