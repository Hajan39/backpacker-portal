import { useTranslation } from "react-i18next";
import type { Job } from "@/types/jobs";

const LINK_CLASS = "underline underline-offset-2 hover:text-primary";

/**
 * Credit lines the job feeds require wherever their adverts are shown. The
 * links are followed on purpose (no `nofollow`).
 */
export function SourceCredits({ jobs }: { jobs: Pick<Job, "source">[] }) {
  const { t } = useTranslation();
  const sources = new Set(jobs.map((job) => job.source?.toLowerCase()));
  const adzuna = sources.has("adzuna");
  const remoteOk = sources.has("remoteok");

  if (!(adzuna || remoteOk)) {
    return null;
  }

  return (
    <p className="my-2 flex flex-wrap gap-x-4 text-muted-foreground text-xs">
      {adzuna && (
        <a
          className={LINK_CLASS}
          href="https://www.adzuna.com"
          rel="noopener"
          target="_blank"
        >
          Jobs by Adzuna
        </a>
      )}
      {remoteOk && (
        <a
          className={LINK_CLASS}
          href="https://remoteok.com"
          rel="noopener"
          target="_blank"
        >
          {t("jobs.card.remoteOk", "Remote jobs from Remote OK")}
        </a>
      )}
    </p>
  );
}
