import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { MessageSquare, Search } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { FilterInput } from "@/components/common/filter-input";
import { FilterSelect } from "@/components/common/filter-select";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { MyReviews } from "@/components/employers/my-reviews";
import { Stars } from "@/components/employers/review-parts";
import { requestAuth } from "@/components/layout/auth-events";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCountries } from "@/hooks/use-location-data";
import {
  type EmployerFilters,
  listEmployers,
  PAGE_SIZE,
} from "@/services/employers/employers-service";
import { EMPLOYER_KINDS } from "@/services/employers/review-form";
import { countryName } from "@/utils/job-format";

const EmployersPage: React.FC = () => {
  const { t, i18n } = useTranslation("employers");
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();
  const { countries } = useCountries();
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [kind, setKind] = useState("");
  const [sort, setSort] = useState<EmployerFilters["sort"]>("newest");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const term = useDebouncedValue(search, 300);
  const filters = { search: term, country, kind, sort };
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["employers", filters, limit],
    queryFn: () => listEmployers(filters, limit),
    placeholderData: (previous) => previous,
  });

  const write = () => {
    if (currentUser) {
      void navigate({ to: "/employers/review" });
    } else {
      requestAuth({ mode: "login", next: "/employers/review" });
    }
  };

  const countryOptions = Object.keys(countries ?? {})
    .map((code) => ({ value: code, label: countryName(code, i18n.language) }))
    .sort((a, b) => a.label.localeCompare(b.label, i18n.language));
  const filtered = Boolean(term.trim() || country || kind);

  const renderList = () => {
    if (isPending) {
      return (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      );
    }
    if (isError) {
      return (
        <div className="py-12 text-center" role="alert">
          <p className="mb-4 text-danger">{t("errors.load")}</p>
          <Button onClick={() => void refetch()} variant="outline">
            {t("translation:common.retry")}
          </Button>
        </div>
      );
    }
    if (data.length === 0) {
      return filtered ? (
        <EmptyState
          description={t("list.noMatchText")}
          icon={Search}
          title={t("list.noMatchTitle")}
        />
      ) : (
        <EmptyState
          action={{ label: t("list.write"), onClick: write }}
          description={t("list.emptyText")}
          icon={MessageSquare}
          title={t("list.emptyTitle")}
        />
      );
    }
    return (
      <>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((employer) => (
            <li className="min-w-0" key={employer.id}>
              <Link
                className="block h-full"
                params={{ slug: employer.slug }}
                to="/employers/$slug"
              >
                <Card className="h-full gap-2 p-5 transition-shadow hover:shadow-md">
                  <h2 className="wrap-anywhere font-semibold text-foreground text-lg">
                    {employer.name}
                  </h2>
                  <p className="break-words text-muted-foreground text-sm">
                    {employer.town},{" "}
                    {countryName(employer.country_code, i18n.language)} ·{" "}
                    {t(`kinds.${employer.kind}`)}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2">
                    <Stars rating={employer.rating} />
                    <span className="text-muted-foreground text-sm">
                      {t("reviews", { count: employer.review_count })}
                    </span>
                  </p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
        {data.length === limit && (
          <div className="mt-6 text-center">
            <Button
              onClick={() => setLimit(limit + PAGE_SIZE)}
              variant="outline"
            >
              {t("list.loadMore")}
            </Button>
          </div>
        )}
      </>
    );
  };

  return (
    <PageLayout
      action={
        // The empty page has the same button in the middle.
        (filtered || data?.length !== 0) && (
          <Button onClick={write}>{t("list.write")}</Button>
        )
      }
      description={t("list.subtitle")}
      title={t("list.title")}
      useHeroMode={true}
    >
      <SEOHead description={t("list.subtitle")} title={t("list.title")} />
      {isSessionReady && currentUser && <MyReviews userId={currentUser.id} />}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 max-sm:[&>*:first-child]:col-span-2 max-sm:[&>*:last-child]:col-span-2">
        <FilterInput
          id="employer-search"
          label={t("list.searchLabel")}
          onChange={setSearch}
          value={search}
        />
        <FilterSelect
          id="employer-country"
          label={t("list.country")}
          onChange={setCountry}
          options={countryOptions}
          value={country}
        />
        <FilterSelect
          id="employer-kind"
          label={t("list.kind")}
          onChange={setKind}
          options={EMPLOYER_KINDS.map((value) => ({
            value,
            label: t(`kinds.${value}`),
          }))}
          value={kind}
        />
        <div>
          <label
            className="mb-1 block font-medium text-foreground text-sm"
            htmlFor="employer-sort"
          >
            {t("list.sort")}
          </label>
          <NativeSelect
            id="employer-sort"
            onChange={(e) =>
              setSort(e.target.value === "rating" ? "rating" : "newest")
            }
            value={sort}
          >
            <option value="newest">{t("list.sortNewest")}</option>
            <option value="rating">{t("list.sortRating")}</option>
          </NativeSelect>
        </div>
      </div>
      {renderList()}
    </PageLayout>
  );
};

export default EmployersPage;
