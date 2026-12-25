/**
 * Who acts for which business, and adverts worth a look. English only, like
 * the rest of the admin. What counts as evidence: docs/employer-checks.md.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminNav } from "@/components/admin/admin-nav";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  CHECK_STATUSES,
  type CheckStatus,
  checkProblem,
  decideEmployerCheck,
  type EmployerCheck,
  type EmployerCheckEvent,
  employerCheckHistory,
  type JobSignal,
  jobSignals,
  listEmployerChecks,
} from "@/services/employers/employer-checks-service";
import { sendReport } from "@/services/trust/trust-service";
import { formatDate } from "@/utils/format-date";
import { countryName } from "@/utils/job-format";

const SIGNALS: Record<string, string> = {
  same_text: "The same text is used for another business or by another member",
  same_contact: "The same contact is in adverts of other members",
  asks_for_money: "Words that often mean a demand for money or documents",
  name_of_checked_employer:
    "Carries the name of a checked employer, but its author is somebody else",
  reported: "Open reports from members",
};

const LINK = "break-all text-primary-800 underline underline-offset-2";

function CheckItem({
  check,
  history,
}: {
  check: EmployerCheck;
  history: EmployerCheckEvent[];
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const decide = useMutation({
    mutationFn: (status: Exclude<CheckStatus, "pending">) =>
      decideEmployerCheck(check, status, reason),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["employer-checks"] }),
  });
  const button = (
    status: Exclude<CheckStatus, "pending">,
    label: string,
    variant: "primary" | "outline"
  ) => (
    <Button
      disabled={decide.isPending || (status !== "approved" && !reason.trim())}
      onClick={() => decide.mutate(status)}
      type="button"
      variant={variant}
    >
      {label}
    </Button>
  );
  return (
    <Card className="gap-3 p-4" data-testid="employer-check">
      <h3 className="wrap-anywhere font-semibold text-lg">
        {check.name}, {check.town}, {countryName(check.country_code, "en")}
      </h3>
      <p className="text-slate-600 text-sm">
        <a className={LINK} href={`/users/${check.member_id}`}>
          The member
        </a>{" "}
        says they are: {check.position}
      </p>
      <dl className="space-y-1 text-sm">
        <dt className="font-medium">Register</dt>
        <dd>
          <a
            className={LINK}
            href={check.register_url}
            rel="noopener noreferrer nofollow"
            target="_blank"
          >
            {check.register_url}
          </a>
        </dd>
        {check.website && (
          <>
            <dt className="font-medium">Website</dt>
            <dd>
              <a
                className={LINK}
                href={check.website}
                rel="noopener noreferrer nofollow"
                target="_blank"
              >
                {check.website}
              </a>
            </dd>
          </>
        )}
        {check.note && (
          <>
            <dt className="font-medium">How to ask the business</dt>
            <dd className="wrap-anywhere whitespace-pre-line">{check.note}</dd>
          </>
        )}
      </dl>
      <ul className="text-slate-700 text-sm">
        {history.map((event) => (
          <li className="wrap-anywhere" key={event.id}>
            {formatDate(event.created_at)}: {event.action}
            {event.reason && `, ${event.reason}`}
          </li>
        ))}
      </ul>
      {(check.status === "pending" || check.status === "approved") && (
        <>
          <label className="block text-sm">
            <span className="font-medium">
              Reason (the member reads it; needed unless you approve)
            </span>
            <input
              className="mt-1 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-base sm:text-sm"
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              value={reason}
            />
          </label>
          {decide.isError && (
            <p className="text-red-700 text-sm" role="alert">
              {(decide.error as { code?: string }).code === "P0002"
                ? "This changed meanwhile, or it is your own request. Load the page again."
                : `Saving failed (${checkProblem(decide.error)}).`}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {check.status === "pending" ? (
              <>
                {button("approved", "Approve", "primary")}
                {button("rejected", "Reject", "outline")}
              </>
            ) : (
              button("revoked", "Revoke", "outline")
            )}
          </div>
        </>
      )}
    </Card>
  );
}

function Signals() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["job-signals"],
    queryFn: jobSignals,
  });
  const open = useMutation({
    mutationFn: ({ id, why }: { id: string; why: string }) =>
      sendReport("job", id, "scam", why),
    onSuccess: (isNew) =>
      toast.success(isNew ? "Added to the reports" : "You have reported it"),
    onError: () => toast.error("That did not work"),
  });
  const jobs = new Map<string, JobSignal[]>();
  for (const row of data ?? []) {
    jobs.set(row.job_id, [...(jobs.get(row.job_id) ?? []), row]);
  }
  return (
    <section className="mt-10">
      <h2 className="font-semibold text-xl">Adverts worth a look</h2>
      <p className="mb-4 text-slate-700 text-sm">
        Found by simple rules in adverts written by members. Nothing happens to
        them on its own; open a case to decide in Reports.
      </p>
      {isPending && <p>Loading...</p>}
      {isError && (
        <p className="text-red-700" role="alert">
          The adverts could not be loaded.
        </p>
      )}
      {data?.length === 0 && <p>Nothing here.</p>}
      <ul className="space-y-4">
        {[...jobs].map(([id, rows]) => {
          const why = rows.map(
            ({ signal, detail }) => `${SIGNALS[signal] ?? signal}: ${detail}`
          );
          return (
            <li key={id}>
              <Card className="gap-2 p-4" data-testid="job-signal">
                <h3 className="wrap-anywhere font-semibold">
                  <a className={LINK} href={`/marketplace/jobs/${id}`}>
                    {rows[0].title}
                  </a>
                  , {rows[0].company}
                </h3>
                <ul className="wrap-anywhere list-disc pl-5 text-sm">
                  {why.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <div>
                  <Button
                    disabled={open.isPending}
                    onClick={() =>
                      open.mutate({ id, why: why.join("\n").slice(0, 1000) })
                    }
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Open a case
                  </Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const EmployerChecksPage: React.FC = () => {
  const [status, setStatus] = useState<CheckStatus>("pending");
  const { data, isPending, isError } = useQuery({
    queryKey: ["employer-checks", status],
    queryFn: async () => {
      const checks = await listEmployerChecks(status);
      const history = await employerCheckHistory(checks.map(({ id }) => id));
      return { checks, history };
    },
  });
  return (
    <PageLayout maxWidth="lg" title="Employers">
      <SEOHead description="Employer checks" noIndex title="Employers" />
      <AdminNav />
      <h2 className="mb-4 font-semibold text-xl">Who acts for a business</h2>
      <div className="mb-4 flex flex-wrap gap-2">
        {CHECK_STATUSES.map((value) => (
          <Button
            aria-pressed={status === value}
            key={value}
            onClick={() => setStatus(value)}
            type="button"
            variant={status === value ? "primary" : "outline"}
          >
            {value.charAt(0).toUpperCase() + value.slice(1)}
          </Button>
        ))}
      </div>
      {isPending && <p>Loading...</p>}
      {isError && (
        <p className="text-red-700" role="alert">
          The requests could not be loaded.
        </p>
      )}
      {data?.checks.length === 0 && <p>Nothing here.</p>}
      <div className="space-y-4">
        {data?.checks.map((check) => (
          <CheckItem
            check={check}
            history={data.history.filter(
              ({ verification_id }) => verification_id === check.id
            )}
            key={`${check.id}-${check.updated_at}`}
          />
        ))}
      </div>
      <Signals />
    </PageLayout>
  );
};

export default EmployerChecksPage;
