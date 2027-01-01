import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Bed } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { FilterInput } from "@/components/common/filter-input";
import { FilterSelect } from "@/components/common/filter-select";
import { LoadFailed } from "@/components/common/load-failed";
import { PageLayout } from "@/components/common/page-layout";
import { requestAuth } from "@/components/layout/auth-events";
import { StaySwitch } from "@/components/outdoors/stay-switch";
import { SEOHead } from "@/components/seo/seo-head";
import { StayCard } from "@/components/stays/stay-parts";
import { Button } from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { WatchButton } from "@/components/watches/watch-button";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { STAY_KINDS, type StayKind } from "@/services/stays/stay-form";
import {
  myStays,
  type StaySearch,
  searchStays,
} from "@/services/stays/stays-service";
import { watchFromStaySearch } from "@/services/watches/watch-criteria";
import { isFeatureEnabled } from "@/settings/features";
import { countryOptions } from "@/utils/country-names";
import { earliestToday } from "@/utils/local-date";

function MyStays({ userId }: { userId: string }) {
  const { t } = useTranslation("stays");
  const { data, isError, refetch } = useQuery({
    queryKey: ["stays", "mine", userId],
    queryFn: () => myStays(userId),
  });
  if (isError) {
    return <LoadFailed onRetry={() => void refetch()} text={t("loadError")} />;
  }
  if (!data?.length) {
    return null;
  }
  return (
    <section className="mt-10 space-y-3">
      <h2 className="font-semibold text-foreground text-xl">{t("mine")}</h2>
      <ul className="grid gap-3 md:grid-cols-2" data-testid="my-stays">
        {data.map((stay) => (
          <StayCard key={stay.id} mine stay={stay} />
        ))}
      </ul>
    </section>
  );
}

export const StaysPage: React.FC = () => {
  const { t, i18n } = useTranslation(["stays", "outdoors"]);
  const { currentUser } = useAuth();
  const search: StaySearch = useSearch({ from: "/stays/" });
  const navigate = useNavigate({ from: "/stays/" });
  const [town, setTown] = useState(search.town ?? "");
  const wanted = { ...search, town: useDebouncedValue(search.town, 300) };
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["stays", "search", wanted, currentUser?.id],
    queryFn: () => searchStays(wanted, earliestToday()),
    placeholderData: (previous) => previous,
  });

  const change = (patch: StaySearch) =>
    navigate({
      search: (previous: StaySearch) => ({ ...previous, ...patch }),
      replace: true,
    });
  const changeTown = (typed: string) => {
    setTown(typed);
    // At once: a later change would take the visitor back from an offer.
    void change({ town: typed.trim() || undefined });
  };

  const offer = () => {
    if (currentUser) {
      void navigate({ to: "/stays/new" });
    } else {
      requestAuth({ mode: "login", next: "/stays/new" });
    }
  };

  return (
    <PageLayout
      action={<Button onClick={offer}>{t("offer")}</Button>}
      title={t("title")}
      useHeroMode={true}
    >
      <SEOHead
        description={t("subtitle")}
        noIndex={Boolean(search.kind || search.country || search.town)}
        title={t("title")}
      />
      <StaySwitch />
      <p className="mb-4 max-w-2xl text-foreground">{t("subtitle")}</p>
      <div className="mb-6 grid grid-cols-2 items-end gap-3 lg:grid-cols-3 max-sm:[&>*:first-child]:col-span-2">
        <FilterInput
          id="stay-town"
          label={t("form.town")}
          onChange={changeTown}
          value={town}
        />
        <FilterSelect
          id="stay-country"
          label={t("form.country")}
          onChange={(country) => change({ country: country || undefined })}
          options={countryOptions(i18n.resolvedLanguage).map(
            ({ code, name }) => ({ value: code, label: name })
          )}
          value={search.country ?? ""}
        />
        <FilterSelect
          id="stay-kind"
          label={t("form.kind")}
          onChange={(kind) => change({ kind: (kind as StayKind) || undefined })}
          options={STAY_KINDS.map((kind) => ({
            value: kind,
            label: t(`kinds.${kind}`),
          }))}
          value={search.kind ?? ""}
        />
      </div>
      {isFeatureEnabled("watches") && (
        <WatchButton criteria={watchFromStaySearch(search)} />
      )}
      {isPending && (
        <div aria-busy="true" className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      )}
      {isError && (
        <LoadFailed onRetry={() => void refetch()} text={t("loadError")} />
      )}
      {data?.length === 0 && (
        <EmptyState
          action={{
            label: t("outdoors:title"),
            onClick: () => void navigate({ to: "/stays/outdoors" }),
          }}
          description={t("noneHint")}
          icon={Bed}
          title={t("noneFound")}
        />
      )}
      <ul className="grid gap-3 md:grid-cols-2" data-testid="stays-found">
        {data?.map((stay) => (
          <StayCard key={stay.id} stay={stay} />
        ))}
      </ul>
      {currentUser && <MyStays userId={currentUser.id} />}
      <p className="mt-8">
        <Link
          className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
          search={{ perks: ["accommodation"] }}
          to="/marketplace/jobs"
        >
          {t("jobs")}
        </Link>
      </p>
    </PageLayout>
  );
};
