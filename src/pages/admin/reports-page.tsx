/**
 * Reports from members, for moderators. English only, like the rest of the
 * admin.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  decideReport,
  listReports,
  REPORT_STATUSES,
  REPORT_TARGETS,
  type Report,
  type ReportReason,
  type ReportStatus,
  type ReportTarget,
} from "@/services/trust/trust-service";
import { formatDate } from "@/utils/format-date";

const REASONS: Record<ReportReason, string> = {
  scam: "Fraud or a demand for money",
  fake: "Not real, or somebody else's",
  abuse: "Insults or threats",
  illegal: "Against the law",
  spam: "Advertising or repeated posts",
  other: "Something else",
};
const TARGETS: Record<ReportTarget, string> = {
  member: "Member",
  listing: "Listing",
  job: "Job",
  ride: "Ride",
  member_review: "Rating of a member",
  employer_review: "Employer review",
  question: "Question",
  answer: "Answer",
  question_comment: "Comment",
  experience: "Experience on a profile",
};
/** What taking it down does. The rest is decided elsewhere. */
const TAKE_DOWN: Partial<Record<ReportTarget, string>> = {
  question: "The question and everything under it disappear for everybody.",
  answer: "The answer and its comments disappear for everybody.",
  question_comment: "The comment disappears for everybody.",
  experience: "Only its author keeps seeing the entry.",
  listing:
    "The listing leaves the marketplace and lending. Its owner keeps it.",
  job: "The job is closed for good.",
  ride: "The ride is cancelled and its passengers are told.",
  member_review: "The rating disappears from the profile and the average.",
};

const evidenceOf = (report: Report) =>
  Object.entries((report.evidence ?? {}) as Record<string, unknown>).filter(
    ([, value]) => value !== null && !(Array.isArray(value) && !value.length)
  );

function ReportItem({ report }: { report: Report }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const type = report.target_type as ReportTarget;
  const decide = useMutation({
    mutationFn: ({
      status,
      takeDown,
    }: {
      status: ReportStatus;
      takeDown?: boolean;
    }) => decideReport(report, status, note, takeDown),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reports"] }),
  });
  const problem = decide.error as { code?: string; message?: string } | null;
  const closed = report.status === "resolved" || report.status === "dismissed";

  return (
    <Card className="gap-3 p-4" data-testid="report">
      <h2 className="font-semibold text-lg">
        {TARGETS[type]}: {REASONS[report.reason as ReportReason]}
      </h2>
      <p className="text-slate-600 text-sm">
        Sent {formatDate(report.created_at)}.{" "}
        <a className="underline" href={report.link}>
          Open it on the site
        </a>
        {report.target_owner && type !== "member" && (
          <>
            {" · "}
            <a className="underline" href={`/users/${report.target_owner}`}>
              Its author
            </a>
          </>
        )}
        {report.reporter_id && (
          <>
            {" · "}
            <a className="underline" href={`/users/${report.reporter_id}`}>
              Who reported it
            </a>
          </>
        )}
      </p>
      {report.details && (
        <p className="wrap-anywhere whitespace-pre-line">{report.details}</p>
      )}
      <details className="rounded-md bg-slate-50 p-3 text-sm">
        <summary className="cursor-pointer font-medium">
          How it looked when it was reported
        </summary>
        <dl className="mt-2 space-y-2">
          {evidenceOf(report).map(([name, value]) => (
            <div key={name}>
              <dt className="text-slate-600">{name}</dt>
              <dd className="wrap-anywhere whitespace-pre-line">
                {Array.isArray(value) ? value.join("\n") : String(value)}
              </dd>
            </div>
          ))}
        </dl>
      </details>
      {report.report_events.length > 0 && (
        <ul className="text-slate-700 text-sm">
          {report.report_events.map((event) => (
            <li className="wrap-anywhere" key={event.id}>
              {formatDate(event.created_at)}: {event.action.replace("_", " ")}
              {event.note && `, ${event.note}`}
            </li>
          ))}
        </ul>
      )}
      <label className="block text-sm">
        <span className="font-medium">Why (only moderators read it)</span>
        <input
          className="mt-1 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-base sm:text-sm"
          maxLength={1000}
          onChange={(event) => setNote(event.target.value)}
          value={note}
        />
      </label>
      {problem && (
        <p className="text-red-700 text-sm" role="alert">
          {problem.code === "P0002" &&
            "Somebody has decided this meanwhile. Load the page again."}
          {problem.message === "handover_open" &&
            "The listing is being handed over. Wait until that ends."}
          {problem.code !== "P0002" &&
            problem.message !== "handover_open" &&
            "Saving failed."}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {closed ? (
          <Button
            disabled={decide.isPending}
            onClick={() => decide.mutate({ status: "open" })}
            type="button"
            variant="outline"
          >
            Open again
          </Button>
        ) : (
          <>
            {TAKE_DOWN[type] && (
              <Button
                disabled={decide.isPending}
                onClick={() => setAsking(true)}
                type="button"
                variant="destructive"
              >
                Take down and resolve
              </Button>
            )}
            <Button
              disabled={decide.isPending}
              onClick={() => decide.mutate({ status: "resolved" })}
              type="button"
            >
              Resolve
            </Button>
            <Button
              disabled={decide.isPending}
              onClick={() => decide.mutate({ status: "dismissed" })}
              type="button"
              variant="outline"
            >
              Dismiss
            </Button>
            {report.status === "open" && (
              <Button
                disabled={decide.isPending}
                onClick={() => decide.mutate({ status: "escalated" })}
                type="button"
                variant="outline"
              >
                Escalate
              </Button>
            )}
          </>
        )}
      </div>
      <ConfirmDialog
        confirmLabel="Take down"
        description={TAKE_DOWN[type]}
        onConfirm={() => decide.mutate({ status: "resolved", takeDown: true })}
        onOpenChange={setAsking}
        open={asking}
        title="Take this down?"
        variant="destructive"
      />
    </Card>
  );
}

const ReportsPage: React.FC = () => {
  const [status, setStatus] = useState<ReportStatus>("open");
  const [type, setType] = useState<ReportTarget | "">("");
  const { data, isPending, isError } = useQuery({
    queryKey: ["reports", status, type],
    queryFn: () => listReports(status, type),
  });
  return (
    <PageLayout maxWidth="lg" title="Reports">
      <SEOHead description="Reports from members" noIndex title="Reports" />
      <AdminNav />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {REPORT_STATUSES.map((value) => (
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
        <select
          aria-label="What was reported"
          className="h-11 rounded-md border border-slate-300 bg-white px-3 text-base sm:text-sm"
          onChange={(event) => setType(event.target.value as ReportTarget | "")}
          value={type}
        >
          <option value="">Everything</option>
          {REPORT_TARGETS.map((value) => (
            <option key={value} value={value}>
              {TARGETS[value]}
            </option>
          ))}
        </select>
      </div>
      {isPending && <p>Loading...</p>}
      {isError && (
        <p className="text-red-700" role="alert">
          The reports could not be loaded.
        </p>
      )}
      {data?.length === 0 && <p>Nothing here.</p>}
      <div className="space-y-4">
        {data?.map((report) => (
          <ReportItem
            key={`${report.id}-${report.updated_at}`}
            report={report}
          />
        ))}
      </div>
    </PageLayout>
  );
};

export default ReportsPage;
