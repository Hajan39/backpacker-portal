import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { CheckedEmployerMark } from "@/components/employers/checked-mark";
import {
  formatMonth,
  ScoreList,
  Stars,
} from "@/components/employers/review-parts";
import { requestAuth } from "@/components/layout/auth-events";
import { SEOHead } from "@/components/seo/seo-head";
import { ReportButton } from "@/components/trust/report-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  getEmployer,
  listOwnReviews,
  listReviews,
} from "@/services/employers/employers-service";
import { countryName } from "@/utils/job-format";

const EmployerPage: React.FC = () => {
  const { t, i18n } = useTranslation("employers");
  const { slug } = useParams({ from: "/employers/$slug" });
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();
  const employerQuery = useQuery({
    queryKey: ["employer", slug],
    queryFn: () => getEmployer(slug),
  });
  const reviewsQuery = useQuery({
    queryKey: ["employer-reviews", slug],
    queryFn: () => listReviews(slug),
  });
  const { data: own = [] } = useQuery({
    queryKey: ["employer-own-reviews", currentUser?.id],
    queryFn: () => listOwnReviews(currentUser?.id ?? ""),
    enabled: isSessionReady && Boolean(currentUser),
  });
  const mine = own.find((review) => review.employers?.slug === slug);

  if (employerQuery.isPending || reviewsQuery.isPending) {
    return (
      <PageLayout>
        <div className="flex justify-center py-24">
          <LoadingSpinner />
        </div>
      </PageLayout>
    );
  }
  if (employerQuery.isError || reviewsQuery.isError) {
    return (
      <PageLayout maxWidth="lg">
        <p className="py-12 text-center text-danger" role="alert">
          {t("errors.load")}
        </p>
      </PageLayout>
    );
  }
  const employer = employerQuery.data;
  if (!employer) {
    return (
      <PageLayout maxWidth="lg">
        <SEOHead
          description={t("detail.notFoundText")}
          noIndex
          title={t("detail.notFoundTitle")}
        />
        <EmptyState
          action={{
            label: t("detail.back"),
            onClick: () => void navigate({ to: "/employers" }),
          }}
          description={t("detail.notFoundText")}
          icon={MessageSquare}
          title={t("detail.notFoundTitle")}
        />
      </PageLayout>
    );
  }

  const country = countryName(employer.country_code, i18n.language);
  const write = () => {
    const search = { employer: slug };
    if (currentUser) {
      void navigate({ to: "/employers/review", search });
    } else {
      requestAuth({
        mode: "login",
        next: `/employers/review?employer=${slug}`,
      });
    }
  };

  return (
    <PageLayout maxWidth="lg">
      <SEOHead
        description={t("detail.seoDescription", {
          name: employer.name,
          town: employer.town,
        })}
        title={`${employer.name}, ${employer.town}`}
      />
      <Link
        className="mb-4 inline-flex min-h-11 items-center text-foreground text-sm underline underline-offset-2"
        to="/employers"
      >
        {t("detail.back")}
      </Link>
      <h1 className="break-words font-semibold text-3xl text-foreground">
        {employer.name}
      </h1>
      <p className="mt-1 break-words text-foreground">
        {employer.town}, {country} · {t(`kinds.${employer.kind}`)}
      </p>

      <CheckedEmployerMark slug={slug} />

      <Card className="mt-4 gap-3 p-5">
        <p className="flex flex-wrap items-center gap-x-3">
          <span className="text-2xl">
            <Stars rating={employer.rating} />
          </span>
          <span className="text-muted-foreground">
            {t("reviews", { count: employer.review_count })}
          </span>
        </p>
        <ScoreList scores={employer} />
        <p className="text-foreground text-sm">
          {t("ratings.wouldReturnShare", {
            yes: employer.would_return_count,
            total: employer.review_count,
          })}
        </p>
      </Card>

      <div className="mt-4">
        <Button onClick={write} type="button" variant="primary">
          {mine ? t("detail.edit") : t("list.write")}
        </Button>
      </div>
      <p className="mt-4 text-muted-foreground text-sm">
        {t("detail.disclaimer")}
      </p>

      <ul className="mt-4 space-y-4">
        {reviewsQuery.data.map((review) => (
          <li id={`review-${review.id}`} key={review.id}>
            <Card className="gap-3 p-5">
              <div>
                <p className="break-words font-semibold text-foreground">
                  {review.author_name ?? t("detail.traveller")} · {review.role}
                </p>
                <p className="text-muted-foreground text-sm">
                  {t("detail.worked", {
                    from: formatMonth(review.worked_from, i18n.language),
                    to: formatMonth(review.worked_to, i18n.language),
                  })}
                </p>
              </div>
              <ScoreList scores={review} />
              <p className="text-foreground text-sm">
                {t("ratings.wouldReturn")}:{" "}
                <strong>
                  {t(review.would_return ? "ratings.yes" : "ratings.no")}
                </strong>
              </p>
              <p className="whitespace-pre-line break-words text-foreground">
                {review.text}
              </p>
              {review.employer_reply && (
                <div className="rounded-xl bg-muted p-4">
                  <p className="font-semibold text-foreground text-sm">
                    {t("detail.replyTitle")}
                  </p>
                  <p className="mt-1 whitespace-pre-line break-words text-foreground text-sm">
                    {review.employer_reply}
                  </p>
                </div>
              )}
              {review.id && (
                <ReportButton id={review.id} type="employer_review" />
              )}
            </Card>
          </li>
        ))}
      </ul>

      <section className="mt-8 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-semibold text-foreground text-lg">
          {t("detail.employerTitle")}
        </h2>
        <p className="mt-1 text-foreground text-sm">
          {t("detail.employerText")}
        </p>
        <Link
          className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
          to="/info/contact"
        >
          {t("detail.contact")}
        </Link>
        <br />
        <Link
          className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
          to="/me/employer"
        >
          {t("check.title")}
        </Link>
      </section>
    </PageLayout>
  );
};

export default EmployerPage;
