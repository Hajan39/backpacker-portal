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
  "inline-flex min-h-11 items-center rounded-full border border-input bg-card px-4 font-medium text-foreground text-sm transition-colors hover:border-primary hover:text-primary";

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
      <JobSearchForm inputRef={inputRef} />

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
