import { useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { JobSearchForm } from "@/components/home/job-search-form";
import { JobsLink } from "@/components/jobs/jobs-link";
import { perkLabel } from "@/components/jobs/labels";
import { useJobFacets } from "@/hooks/use-job-facets";
import type { JobPerk } from "@/types/jobs";
import { removeBootScreen } from "@/utils/boot-screen";

const SHORTCUT_PERKS: JobPerk[] = [
  "accommodation",
  "no_experience",
  "working_holiday",
];

const PILL_CLASS =
  "inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 font-medium text-foreground text-sm transition-colors hover:border-input hover:bg-muted";

/** What the portal is and the job search: keyword + country search and one-tap shortcuts into filtered lists. */
export function HomeHero() {
  const { t } = useTranslation();
  const { data: facets, isLoading } = useJobFacets();
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (removeBootScreen()) {
      inputRef.current?.focus();
    }
  }, []);

  const perks = SHORTCUT_PERKS.filter(
    (perk) => !facets || (facets.perk[perk] ?? 0) > 0
  );

  return (
    // The same as the painted start in scripts/build/boot-screen.ts.
    <section className="mx-auto max-w-7xl pb-4 sm:px-6 sm:pt-4 lg:px-8">
      <div className="relative isolate overflow-hidden bg-night sm:rounded-xl">
        <img
          alt=""
          className="-z-20 absolute inset-0 size-full object-cover object-[50%_35%]"
          height={506}
          src="/images/fjord.webp"
          width={900}
        />
        <div className="-z-10 absolute inset-0 bg-linear-to-b from-night/80 to-night/40 md:to-night/60 xl:bg-linear-to-r xl:via-night/60 xl:to-night/0" />
        <div className="px-4 pt-8 pb-5 sm:px-10 sm:pt-20 sm:pb-10">
          <h1 className="max-w-2xl text-balance font-semibold text-3xl text-white tracking-tight sm:text-5xl">
            {t("homepage.hero.headline")}{" "}
            <span className="text-night-accent">
              {t("homepage.hero.headlineAccent")}
            </span>
          </h1>
          <p className="mt-3 max-w-xl text-pretty text-base text-white/90 sm:text-lg">
            {t("homepage.hero.subline")}
          </p>
          <JobSearchForm inputRef={inputRef} />
        </div>
      </div>

      <nav
        aria-label={t("homepage.hero.shortcuts", "Quick searches")}
        className="px-4 sm:px-0"
      >
        <ul className="mt-4 flex min-h-11 flex-wrap items-center gap-2">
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
