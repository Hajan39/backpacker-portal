import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";
import { JobsLink } from "@/components/jobs/jobs-link";
import { useJobFacets } from "@/hooks/use-job-facets";
import { countryFlag, countryName } from "@/utils/job-format";

const SHOWN = 8;
const SKELETONS = ["a", "b", "c", "d"];
const CARD_CLASS =
  "flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm";

// A tile that leads to one or two adverts is a dead end.
const MIN_JOBS = 5;

/** Countries with a real choice of listed jobs, with their number. */
export function BrowseCountries() {
  const { t, i18n } = useTranslation();
  const { data: facets, isLoading } = useJobFacets();
  const countries = Object.entries(facets?.country ?? {})
    .filter(([, count]) => count >= MIN_JOBS)
    .sort(([, a], [, b]) => b - a)
    .slice(0, SHOWN);

  if (!(isLoading || countries.length)) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-countries"
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6"
    >
      <SectionHeading
        accent={t("homepage.countries.titleAccent", "country")}
        id="home-countries"
        title={t("homepage.countries.title", "Browse by")}
      />
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {isLoading
          ? SKELETONS.map((key) => (
              <li
                aria-hidden="true"
                className="h-20 animate-pulse rounded-2xl bg-muted-strong"
                key={key}
              />
            ))
          : countries.map(([code, count]) => (
              <li key={code}>
                <JobsLink
                  className={`${CARD_CLASS} h-full transition hover:border-primary-line hover:shadow-lg`}
                  search={{ country: code }}
                >
                  <span aria-hidden="true" className="text-2xl">
                    {countryFlag(code)}
                  </span>
                  <span className="min-w-0">
                    <span className="block break-words font-semibold text-foreground text-sm">
                      {countryName(code, i18n.language)}
                    </span>
                    <span className="block text-muted-foreground text-xs">
                      {t("jobs.resultsTotal", "{{formattedCount}} job offers", {
                        count,
                        formattedCount: count.toLocaleString(i18n.language),
                      })}
                    </span>
                  </span>
                </JobsLink>
              </li>
            ))}
      </ul>
    </section>
  );
}
