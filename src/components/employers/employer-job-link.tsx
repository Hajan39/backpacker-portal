import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { employerForJob } from "@/services/employers/employers-service";
import { formatRating } from "./review-parts";

type Props = {
  company: string;
  country: string | null;
  location: string | null;
};

/** Shown only when it is clear which reviewed employer the job means. */
export function EmployerJobLink({ company, country, location }: Props) {
  // Never suspends: the job page must not wait for this.
  const { t, i18n, ready } = useTranslation("employers", {
    useSuspense: false,
  });
  const { data } = useQuery({
    queryKey: ["employer-for-job", company, country, location],
    queryFn: () => employerForJob({ company, country, location }),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
  if (!(data && ready)) {
    return null;
  }
  return (
    <Link
      className="inline-flex min-h-11 items-center font-medium text-primary-800 underline underline-offset-2"
      params={{ slug: data.slug }}
      to="/employers/$slug"
    >
      {t("job.link", {
        rating: formatRating(data.rating, i18n.language),
        number: data.review_count,
      })}
    </Link>
  );
}
