import { useAuth } from "@contexts/auth/auth-context";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { Car } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import {
  Field,
  fieldClass,
  SafetyNote,
  SignInNotice,
} from "@/components/meet/meet-ui";
import { RideCard } from "@/components/meet/ride-summary";
import { SEOHead } from "@/components/seo/seo-head";
import { WatchButton } from "@/components/watches/watch-button";
import {
  myRequests,
  myRides,
  type RideSearch,
  searchRides,
} from "@/services/rides/rides-service";
import { toWatchCriteria } from "@/services/watches/watch-criteria";
import { isFeatureEnabled } from "@/settings/features";
import { earliestToday } from "@/utils/local-date";

function State({
  query,
  children,
}: {
  query: { isPending: boolean; isError: boolean; refetch: () => unknown };
  children: ReactNode;
}) {
  const { t } = useTranslation("rides");
  if (query.isPending) {
    return (
      <div className="flex justify-center py-6">
        <LoadingSpinner />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div>
        <p className="mb-3 text-danger" role="alert">
          {t("loadError")}
        </p>
        <Button onClick={() => void query.refetch()} variant="outline">
          {t("translation:common.retry")}
        </Button>
      </div>
    );
  }
  return <>{children}</>;
}

function Lists({ userId }: { userId: string }) {
  const { t } = useTranslation(["rides", "start"]);
  const [search, setSearch] = useState<RideSearch>({
    from: "",
    to: "",
    date: "",
  });
  const found = useQuery({
    queryKey: ["rides", "search", search],
    queryFn: () => searchRides(search),
  });
  const offered = useQuery({
    queryKey: ["rides", "mine", userId],
    queryFn: () => myRides(userId),
  });
  const asked = useQuery({
    queryKey: ["rides", "requests", userId],
    queryFn: () => myRequests(userId),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setSearch({ from: text("from"), to: text("to"), date: text("date") });
  };

  return (
    <div className="space-y-8">
      <Button asChild>
        <Link to="/rides/new">{t("offer")}</Link>
      </Button>

      <section className="space-y-4">
        <h2 className="font-semibold text-foreground text-xl">
          {t("upcoming")}
        </h2>
        <form
          className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-4 sm:items-end"
          onSubmit={submit}
        >
          <Field label={t("fromTown")}>
            <input className={fieldClass} maxLength={80} name="from" />
          </Field>
          <Field label={t("toTown")}>
            <input className={fieldClass} maxLength={80} name="to" />
          </Field>
          <Field label={t("onOrAfter")}>
            <input
              className={fieldClass}
              min={earliestToday()}
              name="date"
              type="date"
            />
          </Field>
          <Button type="submit">{t("search")}</Button>
        </form>
        {isFeatureEnabled("watches") && (
          <WatchButton
            criteria={toWatchCriteria({
              kind: "ride",
              place: search.from,
              toPlace: search.to,
              dateFrom: search.date,
            })}
          />
        )}
        <State query={found}>
          {found.data?.length === 0 ? (
            <EmptyState
              description={t("start:rideHint")}
              icon={Car}
              title={t("noneFound")}
            />
          ) : (
            <ul className="space-y-3" data-testid="rides-found">
              {found.data?.map((ride) => (
                <RideCard key={ride.id} ride={ride} />
              ))}
            </ul>
          )}
        </State>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-foreground text-xl">{t("mine")}</h2>
        <State query={offered}>
          {offered.data?.length === 0 ? (
            <p className="text-muted-foreground">{t("noneMine")}</p>
          ) : (
            <ul className="space-y-3">
              {offered.data?.map((ride) => (
                <RideCard key={ride.id} ride={ride} />
              ))}
            </ul>
          )}
        </State>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-foreground text-xl">
          {t("myRequests")}
        </h2>
        <State query={asked}>
          {asked.data?.every((request) => !request.rides) ? (
            <p className="text-muted-foreground">{t("noRequests")}</p>
          ) : (
            <ul className="space-y-3">
              {asked.data?.map(
                (request) =>
                  // A ride that is over is only shown to those who went.
                  request.rides && (
                    <RideCard
                      extra={t(`status.${request.status}`)}
                      key={request.id}
                      ride={request.rides}
                    />
                  )
              )}
            </ul>
          )}
        </State>
      </section>
    </div>
  );
}

const RidesPage: React.FC = () => {
  const { t } = useTranslation("rides");
  const { currentUser, isSessionReady } = useAuth();

  let content = (
    <div className="flex justify-center py-12">
      <LoadingSpinner size="lg" />
    </div>
  );
  if (isSessionReady) {
    content = currentUser ? (
      <Lists userId={currentUser.id} />
    ) : (
      <SignInNotice button={t("signIn")} next="/rides" text={t("signedOut")} />
    );
  }

  return (
    <PageLayout description={t("subtitle")} title={t("title")}>
      <SEOHead description={t("subtitle")} title={t("title")} />
      <div className="mx-auto max-w-3xl space-y-6">
        <SafetyNote>{t("safety")}</SafetyNote>
        {content}
      </div>
    </PageLayout>
  );
};

export default RidesPage;
