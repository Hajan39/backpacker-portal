/** Reports from members. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminPage, Choices, ListState } from "@/components/admin/admin-page";
import { czechTime, problemOf } from "@/components/admin/admin-texts";
import { Field } from "@/components/admin/field";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { ReasonForm } from "@/components/admin/reason-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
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

const REASONS: Record<ReportReason, string> = {
  scam: "Podvod nebo vymáhání peněz",
  fake: "Není skutečné nebo patří někomu jinému",
  abuse: "Urážky nebo výhrůžky",
  illegal: "V rozporu se zákonem",
  spam: "Reklama nebo opakované příspěvky",
  other: "Něco jiného",
};
const TARGETS: Record<ReportTarget, string> = {
  member: "Člen",
  listing: "Inzerát",
  job: "Práce",
  ride: "Spolujízda",
  member_review: "Hodnocení člena",
  employer_review: "Recenze firmy",
  question: "Otázka",
  answer: "Odpověď",
  question_comment: "Komentář",
  experience: "Zkušenost v profilu",
  story: "Příběh nebo článek",
  stay: "Ubytování",
  spot: "Místo venku",
};
const STATUSES: Record<ReportStatus, string> = {
  open: "Otevřená",
  escalated: "Odložená",
  resolved: "Vyřízená",
  dismissed: "Zamítnutá",
};
const EVENTS: Record<string, string> = {
  escalated: "odloženo",
  resolved: "vyřízeno",
  dismissed: "zamítnuto",
  reopened: "znovu otevřeno",
  taken_down: "skryto",
};
const EVIDENCE: Record<string, string> = {
  title: "Název",
  text: "Text",
  location: "Místo",
  picture: "Fotka",
  photos: "Fotky",
  price: "Cena",
  company: "Firma",
  apply: "Odkaz k přihlášení",
  source: "Zdroj",
  date: "Datum",
  reply: "Odpověď firmy",
};
/** What taking it down does. The rest is decided elsewhere. */
const TAKE_DOWN: Partial<Record<ReportTarget, string>> = {
  question: "Otázka zmizí všem i se vším, co je pod ní.",
  answer: "Odpověď zmizí všem i s komentáři.",
  question_comment: "Komentář zmizí všem.",
  experience: "Záznam uvidí už jen jeho autor.",
  story: "Text uvidí už jen jeho autor.",
  listing: "Inzerát zmizí z tržiště i z půjčování. Majiteli zůstane.",
  job: "Nabídka práce se zavře.",
  ride: "Jízda se zruší a spolucestující dostanou zprávu. Vrátit se nedá.",
  member_review: "Hodnocení zmizí z profilu i z průměru.",
  stay: "Nabídku ubytování uvidí už jen její autor.",
  spot: "Místo zmizí z mapy. Uvidí ho už jen jeho autor.",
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
      /** The reason its author reads. */
      takeDown?: string;
    }) => decideReport(report, status, note, takeDown),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });
  const closed = report.status === "resolved" || report.status === "dismissed";

  return (
    <Card className="gap-3 p-4" data-testid="report">
      <h2 className="font-semibold text-lg">
        {TARGETS[type]}: {REASONS[report.reason as ReportReason]}
      </h2>
      <p className="text-muted-foreground text-sm">
        {czechTime(report.created_at)}.{" "}
        <a className="underline" href={report.link}>
          Otevřít na webu
        </a>
        {report.target_owner && (
          <>
            {" · "}
            <Link
              className="underline"
              params={{ id: report.target_owner }}
              to="/admin/members/$id"
            >
              {type === "member" ? "Účet člena" : "Autor"}
            </Link>
          </>
        )}
        {report.reporter_id && (
          <>
            {" · "}
            <Link
              className="underline"
              params={{ id: report.reporter_id }}
              to="/admin/members/$id"
            >
              Kdo to nahlásil
            </Link>
          </>
        )}
      </p>
      {report.details && (
        <p className="wrap-anywhere whitespace-pre-line">{report.details}</p>
      )}
      <details className="rounded-md bg-muted p-3 text-sm">
        <summary className="cursor-pointer font-medium">
          Jak to vypadalo při nahlášení
        </summary>
        <dl className="mt-2 space-y-2">
          {evidenceOf(report).map(([name, value]) => (
            <div key={name}>
              <dt className="text-muted-foreground">
                {EVIDENCE[name] ?? name}
              </dt>
              <dd className="wrap-anywhere whitespace-pre-line">
                {name === "photos" && Array.isArray(value) ? (
                  <PhotoPicker photos={value.map(String)} />
                ) : (
                  [value].flat().join("\n")
                )}
              </dd>
            </div>
          ))}
        </dl>
      </details>
      {report.report_events.length > 0 && (
        <ul className="text-foreground text-sm">
          {report.report_events.map((event) => (
            <li className="wrap-anywhere" key={event.id}>
              {czechTime(event.created_at)}:{" "}
              {EVENTS[event.action] ?? event.action}
              {event.note && `, ${event.note}`}
            </li>
          ))}
        </ul>
      )}
      <Field
        help="Autor ani ten, kdo to nahlásil, ji neuvidí."
        label="Poznámka jen pro správce"
      >
        {(id) => (
          <Input
            id={id}
            maxLength={1000}
            onChange={(event) => setNote(event.target.value)}
            value={note}
          />
        )}
      </Field>
      {decide.isError && !asking && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(decide.error)}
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
            Otevřít znovu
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
                Skrýt a vyřídit
              </Button>
            )}
            <Button
              disabled={decide.isPending}
              onClick={() => decide.mutate({ status: "resolved" })}
              type="button"
            >
              Vyřídit
            </Button>
            <Button
              disabled={decide.isPending}
              onClick={() => decide.mutate({ status: "dismissed" })}
              type="button"
              variant="outline"
            >
              Zamítnout
            </Button>
            {report.status === "open" && (
              <Button
                disabled={decide.isPending}
                onClick={() => decide.mutate({ status: "escalated" })}
                type="button"
                variant="outline"
              >
                Odložit
              </Button>
            )}
          </>
        )}
      </div>
      {asking && (
        <ReasonForm
          action="Skrýt"
          error={decide.error}
          onCancel={() => {
            decide.reset();
            setAsking(false);
          }}
          onSubmit={(takeDown) =>
            decide.mutate({ status: "resolved", takeDown })
          }
          pending={decide.isPending}
        >
          <p className="text-sm">{TAKE_DOWN[type]}</p>
        </ReasonForm>
      )}
    </Card>
  );
}

const ReportsPage: React.FC = () => {
  const [status, setStatus] = useState<ReportStatus>("open");
  const [type, setType] = useState<ReportTarget | "">("");
  const query = useQuery({
    queryKey: ["reports", status, type],
    queryFn: () => listReports(status, type),
  });
  const { data } = query;
  return (
    <AdminPage
      filters={
        <div className="flex flex-wrap items-center gap-3">
          <Choices
            label="Stav"
            names={STATUSES}
            onChange={setStatus}
            options={REPORT_STATUSES}
            value={status}
          />
          <NativeSelect
            aria-label="Co bylo nahlášeno"
            className="sm:w-56"
            onChange={(event) =>
              setType(event.target.value as ReportTarget | "")
            }
            value={type}
          >
            <option value="">Všechno</option>
            {REPORT_TARGETS.map((value) => (
              <option key={value} value={value}>
                {TARGETS[value]}
              </option>
            ))}
          </NativeSelect>
        </div>
      }
      title="Nahlášení"
    >
      <ListState
        empty={data?.length === 0}
        query={query}
        // The number in the menu counts these too.
        text={
          status === "open" && !type
            ? "Nic nového. Zkontrolujte ještě odložená."
            : undefined
        }
      />
      <div className="space-y-4">
        {data?.map((report) => (
          <ReportItem
            key={`${report.id}-${report.updated_at}`}
            report={report}
          />
        ))}
      </div>
    </AdminPage>
  );
};

export default ReportsPage;
