import { useQuery } from "@tanstack/react-query";
import { Briefcase } from "lucide-react";
import { useTranslation } from "react-i18next";
import { JobAlertForm } from "@/components/jobs/job-alert-form";
import { categoryLabel, perkLabel } from "@/components/jobs/labels";
import { JobsService } from "@/services/jobs/jobs-service";
import { countryName } from "@/utils/job-format";
import { type JobSearch, toJobFilters } from "@/utils/job-search";

const MAX_SUGGESTIONS = 2;
const QUOTES = /^“|”$/g;

type Props = {
  search: JobSearch;
  update: (patch: JobSearch) => void;
  onClear: () => void;
};

type Relaxation = { key: string; label: string; patch: JobSearch };

/**
 * No matches: say which single filter to drop to get the most jobs back
 * (one cheap count request per active filter), and offer the email alert.
 */
export function EmptyResults({ search, update, onClear }: Props) {
  const { t, i18n } = useTranslation();

  const options: Relaxation[] = [
    ...(search.perks ?? []).map((perk) => ({
      key: perk,
      label: perkLabel(t, perk),
      patch: { perks: search.perks?.filter((p) => p !== perk) },
    })),
  ];
  if (search.q) {
    options.push({
      key: "q",
      label: `“${search.q}”`,
      patch: { q: undefined },
    });
  }
  if (search.location) {
    options.push({
      key: "location",
      label: search.location,
      patch: { location: undefined },
    });
  }
  if (search.category) {
    options.push({
      key: "category",
      label: categoryLabel(t, search.category),
      patch: { category: undefined },
    });
  }
  if (search.duration) {
    options.push({
      key: "duration",
      label: t(`jobs.durations.${search.duration}`, search.duration),
      patch: { duration: undefined },
    });
  }
  if (search.country) {
    options.push({
      key: "country",
      label: countryName(search.country, i18n.language),
      patch: { country: undefined },
    });
  }

  const { data: counts } = useQuery({
    queryKey: ["jobs-relaxed", search],
    queryFn: () =>
      Promise.all(
        options.map((option) =>
          JobsService.countJobs(toJobFilters({ ...search, ...option.patch }))
        )
      ),
    enabled: options.length > 0,
  });

  const suggestions = options
    .map((option, index) => ({ ...option, count: counts?.[index] ?? 0 }))
    .filter((option) => option.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_SUGGESTIONS);

  return (
    <div className="space-y-4">
      <div className="py-6 text-center">
        <Briefcase
          aria-hidden="true"
          className="mx-auto mb-3 size-10 text-slate-400"
        />
        <h2 className="font-semibold text-lg text-slate-900">
          {t("jobs.noResults.title", "No job offers found")}
        </h2>
        {options.length > 0 && (
          <div className="mt-3 flex flex-col items-center gap-2">
            {suggestions.map((option) => (
              <button
                className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 font-medium text-slate-800 text-sm hover:border-primary-400"
                key={option.key}
                onClick={() => update(option.patch)}
                type="button"
              >
                {t("jobs.noResults.remove", "Remove “{{label}}”", {
                  label: option.label.replace(QUOTES, ""),
                })}
                {" · "}
                {t("jobs.resultsTotal", "{{formattedCount}} job offers", {
                  count: option.count,
                  formattedCount: option.count.toLocaleString(i18n.language),
                })}
              </button>
            ))}
            <button
              className="min-h-11 font-medium text-primary-800 text-sm underline underline-offset-2"
              onClick={onClear}
              type="button"
            >
              {t("common.filters.clearAll", "Clear all")}
            </button>
          </div>
        )}
      </div>
      <JobAlertForm search={search} />
    </div>
  );
}
