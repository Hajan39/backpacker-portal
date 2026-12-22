import { useTranslation } from "react-i18next";
import { perkLabel } from "@/components/jobs/labels";
import { JOB_PERKS, type Job } from "@/types/jobs";

/** The job's perks in a fixed order, the most sought-after first. */
export function JobPerkBadges({
  job,
  limit,
}: {
  job: Pick<Job, "perks" | "accommodation">;
  limit?: number;
}) {
  const { t } = useTranslation();
  const perks = JOB_PERKS.filter(
    (perk) =>
      job.perks?.includes(perk) ||
      (perk === "accommodation" && job.accommodation)
  ).slice(0, limit);

  if (perks.length === 0) {
    return null;
  }

  return (
    <ul className="flex flex-wrap gap-1.5">
      {perks.map((perk) => (
        <li
          className="rounded-full bg-primary-50 px-2.5 py-0.5 font-medium text-primary-900 text-xs"
          key={perk}
        >
          {perkLabel(t, perk)}
        </li>
      ))}
    </ul>
  );
}
