/** Offers taken from other sites, and what became of them. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  AdminPage,
  Choices,
  ListState,
  SearchForm,
} from "@/components/admin/admin-page";
import {
  AdminCell,
  AdminRow,
  AdminTable,
} from "@/components/admin/admin-table";
import { czechDate } from "@/components/admin/admin-texts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  deleteImportedJob,
  getImportedJobs,
  getImportStats,
  type ImportedJob,
  type ImportStats,
  reimportJob,
} from "@/services/jobs/imported-jobs-service";

type Status = ImportedJob["status"];
const LOOK: Record<Status, { color: string; label: string }> = {
  pending: { color: "bg-warning-soft text-warning", label: "Čeká" },
  imported: { color: "bg-success-soft text-success", label: "Na webu" },
  failed: { color: "bg-danger-soft text-danger", label: "Chyba" },
  skipped: { color: "bg-muted text-foreground", label: "Vynecháno" },
};
const FILTERS = ["all", "pending", "imported", "failed", "skipped"] as const;
type Filter = (typeof FILTERS)[number];
/** The most the page loads at once. */
const LIMIT = 100;
const WEB = /^https?:\/\//i;
const LINK = "text-primary underline underline-offset-2";

const namesWith = (stats?: ImportStats) =>
  Object.fromEntries(
    FILTERS.map((filter) => {
      const label = filter === "all" ? "Vše" : LOOK[filter].label;
      const count = stats?.[filter === "all" ? "total" : filter];
      return [filter, count === undefined ? label : `${label} (${count})`];
    })
  ) as Record<Filter, string>;

function Details({ job }: { job: ImportedJob }) {
  const raw = job.raw_data as {
    sourceUrl?: string;
    salaryText?: string;
    category?: string;
    tags?: string[];
  };
  const facts: [string, string | undefined][] = [
    ["Číslo u zdroje", job.external_id],
    ["Obor", raw.category],
    ["Mzda", raw.salaryText],
    ["Štítky", raw.tags?.join(", ")],
    ["Popis", job.description?.slice(0, 500)],
  ];
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center text-primary lg:min-h-9">
        Podrobnosti
      </summary>
      <dl className="space-y-2">
        {facts.map(
          ([name, value]) =>
            value && (
              <div key={name}>
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="whitespace-pre-line">{value}</dd>
              </div>
            )
        )}
      </dl>
      {raw.sourceUrl && WEB.test(raw.sourceUrl) && (
        <a
          className={`${LINK} inline-flex min-h-11 items-center`}
          href={raw.sourceUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          Otevřít u zdroje
        </a>
      )}
    </details>
  );
}

function JobRow({ job }: { job: ImportedJob }) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const reload = () => {
    for (const key of ["imported-jobs", "imported-jobs-stats", "jobs"]) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
  const take = useMutation({
    mutationFn: () => reimportJob(job.id, currentUser?.id ?? ""),
    onSuccess: ({ success }) =>
      success
        ? toast.success("Importováno")
        : toast.error("Import se nepovedl"),
    onError: () => toast.error("Import se nepovedl"),
    // A refused one has its reason written down.
    onSettled: reload,
  });
  const remove = useMutation({
    mutationFn: () => deleteImportedJob(job.id),
    onSuccess: () => {
      toast.success("Záznam smazán");
      reload();
    },
    onError: () => toast.error("Smazání se nepovedlo"),
  });
  const { color, label } = LOOK[job.status];
  return (
    <AdminRow>
      <AdminCell>
        <p className="font-medium">{job.title}</p>
        <p className="text-muted-foreground">
          {[job.company, job.location].filter(Boolean).join(", ")}
        </p>
        <Details job={job} />
      </AdminCell>
      <AdminCell>
        <Badge className={color}>{label}</Badge>
        {job.error_message && (
          <p className="mt-1 text-danger">{job.error_message}</p>
        )}
      </AdminCell>
      <AdminCell label="Zdroj">{job.source}</AdminCell>
      <AdminCell label="Staženo">{czechDate(job.imported_at)}</AdminCell>
      <AdminCell>
        <div className="flex flex-wrap gap-2">
          {job.status !== "imported" && (
            <Button
              loading={take.isPending}
              onClick={() => take.mutate()}
              variant="outline"
            >
              Importovat
            </Button>
          )}
          {job.status === "imported" && job.job_id && (
            <Button asChild variant="outline">
              <a href={`/marketplace/jobs/${job.job_id}`}>Otevřít na webu</a>
            </Button>
          )}
          <Button
            loading={remove.isPending}
            onClick={() => setAsking(true)}
            variant="destructive"
          >
            Smazat
          </Button>
        </div>
        <ConfirmDialog
          cancelLabel="Zrušit"
          confirmLabel="Smazat"
          description="Smaže se jen záznam o importu. Nabídka na webu zůstane."
          onConfirm={() => remove.mutate()}
          onOpenChange={setAsking}
          open={asking}
          title="Smazat záznam?"
          variant="destructive"
        />
      </AdminCell>
    </AdminRow>
  );
}

const ImportedJobsPage: React.FC = () => {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: ["imported-jobs", filter, search],
    queryFn: () =>
      getImportedJobs({
        status: filter === "all" ? undefined : filter,
        search: search || undefined,
        limit: LIMIT,
      }),
  });
  const { data: stats } = useQuery({
    queryKey: ["imported-jobs-stats"],
    queryFn: getImportStats,
  });
  const jobs = query.data ?? [];
  return (
    <AdminPage
      filters={
        <>
          <SearchForm label="Název, firma nebo místo" onSearch={setSearch} />
          <Choices
            label="Stav importu"
            names={namesWith(stats)}
            onChange={setFilter}
            options={FILTERS}
            value={filter}
          />
        </>
      }
      title="Importované práce"
    >
      <ListState empty={jobs.length === 0} query={query} />
      {jobs.length > 0 && (
        <AdminTable
          head={["Nabídka", "Stav", "Zdroj", "Staženo", "Akce"]}
          label="Importované práce"
        >
          {jobs.map((job) => (
            <JobRow job={job} key={job.id} />
          ))}
        </AdminTable>
      )}
      {jobs.length === LIMIT && (
        <p className="mt-3 text-muted-foreground text-sm">
          Zobrazeno prvních {LIMIT}. Ostatní najdete hledáním.
        </p>
      )}
    </AdminPage>
  );
};

export default ImportedJobsPage;
