import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { SafetyNote } from "@/components/meet/meet-ui";
import { RideFacts } from "@/components/meet/ride-summary";
import { SEOHead } from "@/components/seo/seo-head";
import { BudgetSummary } from "@/components/travel/budget-summary";
import { Button } from "@/components/ui/button";
import { formatDay } from "@/pages/tools/format";
import { sharedTrip } from "@/services/travel/trip-service";

/** What somebody without an account sees behind a read-only link. */
const SharedTripPage: React.FC = () => {
  const { t, i18n } = useTranslation(["trips", "rides"]);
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
          {/* A page can be newer than the database for a moment. */}
          {trip.rides?.length > 0 && (
            <section className="space-y-2" data-testid="shared-rides">
              <h2 className="font-semibold text-foreground text-xl">
                {t("rides:title")}
              </h2>
              <ul className="divide-y divide-border">
                {trip.rides.map((ride, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list without ids.
                  <li className="py-3 text-sm" key={index}>
                    <h3 className="wrap-anywhere font-medium text-base text-foreground">
                      {ride.from_town} → {ride.to_town}
                    </h3>
                    <RideFacts ride={ride} />
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground text-sm">
                {t("rides:contributionHint")} {t("ride.pay")}
              </p>
            </section>
          )}
          {trip.budget && (
            <section className="space-y-3">
              <h2 className="font-semibold text-foreground text-xl">
                {t("budget.title")}
              </h2>
              <BudgetSummary budget={trip.budget} />
            </section>
          )}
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
