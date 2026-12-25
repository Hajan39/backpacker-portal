import { Link, useRouter } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { type FormEvent, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AREAS_ID } from "@/components/home/home-areas";
import { CountrySelect } from "@/components/jobs/job-filters";
import { JobsLink } from "@/components/jobs/jobs-link";
import { perkLabel } from "@/components/jobs/labels";
import { useJobFacets } from "@/hooks/use-job-facets";
import type { JobPerk } from "@/types/jobs";
import { bootQuery, removeBootScreen } from "@/utils/boot-screen";
import { jobSearchHref } from "@/utils/job-search";

const SHORTCUT_PERKS: JobPerk[] = [
  "accommodation",
  "no_experience",
  "ski",
  "summer",
  "working_holiday",
  "immediate_start",
];

const PILL_CLASS =
  "inline-flex min-h-11 items-center rounded-full border border-input bg-card px-4 font-medium text-foreground text-sm transition-colors hover:border-primary hover:text-primary";

const CTA_CLASS =
  "inline-flex min-h-12 items-center rounded-xl px-6 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/** What the portal is, two ways on, and the job search: keyword + country search and one-tap shortcuts into filtered lists. */
export function HomeHero() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: facets, isLoading } = useJobFacets();
  const [country, setCountry] = useState("");
  const [typed] = useState(bootQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (removeBootScreen()) {
      inputRef.current?.focus();
    }
  }, []);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    router.history.push(jobSearchHref({ q, country }));
  };

  const perks = SHORTCUT_PERKS.filter(
    (perk) => !facets || (facets.perk[perk] ?? 0) > 0
  );

  return (
    <section className="mx-auto max-w-5xl px-4 pt-8 pb-4 text-center sm:px-6 sm:pt-16">
      <h1 className="text-balance font-bold text-3xl text-foreground tracking-tight sm:text-5xl">
        {t("homepage.hero.headline")}{" "}
        <span className="font-accent text-primary">
          {t("homepage.hero.headlineAccent")}
        </span>
      </h1>
      <p className="mx-auto mt-3 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
        {t("homepage.hero.subline")}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <a
          className={`${CTA_CLASS} bg-primary text-primary-foreground hover:bg-primary-hover`}
          href={`#${AREAS_ID}`}
        >
          {t("homepage.hero.explore")}
        </a>
        <Link
          className={`${CTA_CLASS} border border-input bg-card text-foreground hover:border-primary`}
          to="/marketplace/jobs"
        >
          {t("homepage.hero.findWork")}
        </Link>
      </div>

      <p className="mt-8 font-medium text-foreground">
        {t("homepage.hero.jobsHint")}
      </p>
      <form
        className="mx-auto mt-3 flex max-w-3xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg sm:flex-row sm:items-center"
        onSubmit={handleSearch}
      >
        <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 focus-within:ring-2 focus-within:ring-ring">
          <Search
            aria-hidden="true"
            className="size-5 shrink-0 text-muted-foreground"
          />
          <input
            aria-label={t("homepage.hero.searchLabel", "Search jobs")}
            className="h-12 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
            defaultValue={typed}
            name="q"
            placeholder={t(
              "homepage.hero.keywordPlaceholder",
              "Job, company or place"
            )}
            ref={inputRef}
            type="search"
          />
        </label>
        <CountrySelect
          className="h-12 sm:w-56"
          facets={facets}
          onChange={setCountry}
          value={country}
        />
        <button
          className="min-h-12 shrink-0 rounded-xl bg-primary px-6 font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          type="submit"
        >
          {t("homepage.hero.searchButton", "Search jobs")}
        </button>
      </form>

      <nav aria-label={t("homepage.hero.shortcuts", "Quick searches")}>
        <ul className="mt-4 flex min-h-24 flex-wrap content-start items-center justify-center gap-2 sm:min-h-11">
          {isLoading ? (
            <li
              aria-hidden="true"
              className="h-11 w-full max-w-md animate-pulse rounded-full bg-muted-strong"
            />
          ) : (
            <>
              {perks.map((perk) => (
                <li key={perk}>
                  <JobsLink className={PILL_CLASS} search={{ perks: [perk] }}>
                    {perkLabel(t, perk)}
                  </JobsLink>
                </li>
              ))}
              <li>
                <JobsLink
                  className={PILL_CLASS}
                  search={{ category: "agriculture" }}
                >
                  {t("homepage.categories.agriculture", "Farm work")}
                </JobsLink>
              </li>
            </>
          )}
        </ul>
      </nav>
    </section>
  );
}
