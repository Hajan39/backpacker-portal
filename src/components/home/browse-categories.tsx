import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";
import { JobsLink } from "@/components/jobs/jobs-link";
import { categoryLabel } from "@/components/jobs/labels";
import { useJobFacets } from "@/hooks/use-job-facets";
import { JOB_CATEGORIES } from "@/utils/constants";

export function BrowseCategories() {
  const { t } = useTranslation();
  const { data: facets, isLoading } = useJobFacets();
  const categories = JOB_CATEGORIES.map(({ value }) => ({
    value,
    count: facets?.category[value],
  })).filter(
    ({ value, count }) => value !== "other" && (!facets || (count ?? 0) > 0)
  );

  return (
    <section
      aria-labelledby="home-categories"
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6"
    >
      <SectionHeading
        accent={t("homepage.categories.titleAccent", "category")}
        id="home-categories"
        title={t("homepage.categories.title", "Browse by")}
      />
      <ul className="flex min-h-24 flex-wrap content-start justify-center gap-2 sm:min-h-11">
        {!isLoading &&
          categories.map(({ value, count }) => (
            <li key={value}>
              <JobsLink
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 font-medium text-slate-800 text-sm hover:border-primary-400"
                search={{ category: value }}
              >
                {categoryLabel(t, value)}
                {count !== undefined && (
                  <span className="text-slate-500 text-xs">{count}</span>
                )}
              </JobsLink>
            </li>
          ))}
      </ul>
    </section>
  );
}
