/**
 * Who acts for which business, and adverts worth a look. What counts as evidence: docs/employer-checks.md.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPage } from "@/components/admin/admin-page";
import { czechDate } from "@/components/admin/admin-texts";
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
import { countryName } from "@/utils/job-format";

const SIGNALS: Record<string, string> = {
  same_text: "Stejný text má i jiná firma nebo jiný člen",
  same_contact: "Stejný kontakt je v inzerátech jiných členů",
  asks_for_money: "Slova, která často znamenají vymáhání peněz nebo dokladů",
  name_of_checked_employer: "Nese jméno ověřené firmy, ale psal ho někdo jiný",
  reported: "Otevřená nahlášení od členů",
};

const STATUSES: Record<CheckStatus, string> = {
  pending: "Čekají",
  approved: "Ověřené",
  rejected: "Zamítnuté",
  revoked: "Odebrané",
};
const EVENTS: Record<string, string> = {
  requested: "žádost",
  changed: "úprava žádosti",
  approved: "schváleno",
  rejected: "zamítnuto",
  revoked: "ověření odebráno",
  withdrawn: "žádost stažena",
};

const LINK = "break-all text-primary underline underline-offset-2";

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employer-checks"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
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
        {check.name}, {check.town}, {countryName(check.country_code, "cs")}
      </h3>
      <p className="text-muted-foreground text-sm">
        <Link
          className={LINK}
          params={{ id: check.member_id }}
          to="/admin/members/$id"
        >
          Člen
        </Link>{" "}
        uvádí svou pozici: {check.position}
      </p>
      <dl className="space-y-1 text-sm">
        <dt className="font-medium">Rejstřík</dt>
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
            <dt className="font-medium">Web</dt>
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
            <dt className="font-medium">Jak se firmy zeptat</dt>
            <dd className="wrap-anywhere whitespace-pre-line">{check.note}</dd>
          </>
        )}
      </dl>
      <ul className="text-foreground text-sm">
        {history.map((event) => (
          <li className="wrap-anywhere" key={event.id}>
            {czechDate(event.created_at)}:{" "}
            {EVENTS[event.action] ?? event.action}
            {event.reason && `, ${event.reason}`}
          </li>
        ))}
      </ul>
      {(check.status === "pending" || check.status === "approved") && (
        <>
          <label className="block text-sm">
            <span className="font-medium">
              Důvod (člen ho uvidí; bez něj jde jen schválit)
            </span>
            <input
              className="mt-1 h-11 w-full rounded-md border border-input bg-card px-3 text-base sm:text-sm"
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              value={reason}
            />
          </label>
          {decide.isError && (
            <p className="text-danger text-sm" role="alert">
              {(decide.error as { code?: string }).code === "P0002"
                ? "Mezitím se to změnilo, nebo je to vaše vlastní žádost. Načtěte stránku znovu."
                : `Uložení se nepovedlo (${checkProblem(decide.error)}).`}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {check.status === "pending" ? (
              <>
                {button("approved", "Schválit", "primary")}
                {button("rejected", "Zamítnout", "outline")}
              </>
            ) : (
              button("revoked", "Odebrat ověření", "outline")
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
      toast.success(isNew ? "Přidáno mezi nahlášení" : "Už jste to nahlásili"),
    onError: () => toast.error("Nepovedlo se to"),
  });
  const jobs = new Map<string, JobSignal[]>();
  for (const row of data ?? []) {
    jobs.set(row.job_id, [...(jobs.get(row.job_id) ?? []), row]);
  }
  return (
    <section className="mt-10">
      <h2 className="font-semibold text-xl">Inzeráty, na které se podívat</h2>
      <p className="mb-4 text-foreground text-sm">
        Našla je jednoduchá pravidla v inzerátech od členů. Samo se s nimi nic
        nestane. O případu rozhodnete v části Nahlášení.
      </p>
      {isPending && <p>Načítám...</p>}
      {isError && (
        <p className="text-danger" role="alert">
          Inzeráty se nepodařilo načíst.
        </p>
      )}
      {data?.length === 0 && <p>Nic tu není.</p>}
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
                    Založit případ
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
    <AdminPage title="Ověření firem">
      <h2 className="mb-4 font-semibold text-xl">Kdo jedná za firmu</h2>
      <div className="mb-4 flex flex-wrap gap-2">
        {CHECK_STATUSES.map((value) => (
          <Button
            aria-pressed={status === value}
            key={value}
            onClick={() => setStatus(value)}
            type="button"
            variant={status === value ? "primary" : "outline"}
          >
            {STATUSES[value]}
          </Button>
        ))}
      </div>
      {isPending && <p>Načítám...</p>}
      {isError && (
        <p className="text-danger" role="alert">
          Žádosti se nepodařilo načíst.
        </p>
      )}
      {data?.checks.length === 0 && <p>Nic tu není.</p>}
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
    </AdminPage>
  );
};

export default EmployerChecksPage;
