/**
 * Admin page for managing imported jobs
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Filter,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPage } from "@/components/admin/admin-page";
import { czechDate } from "@/components/admin/admin-texts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  deleteImportedJob,
  getImportedJobs,
  getImportStats,
  type ImportedJob,
  type ImportStats,
  reimportJob,
} from "@/services/jobs/imported-jobs-service";

function StatusBadge({ status }: { status: ImportedJob["status"] }) {
  const variants: Record<
    ImportedJob["status"],
    { color: string; label: string }
  > = {
    pending: { color: "bg-warning-soft text-warning", label: "Čeká" },
    imported: { color: "bg-success-soft text-success", label: "Na webu" },
    failed: { color: "bg-danger-soft text-danger", label: "Chyba" },
    skipped: { color: "bg-muted text-foreground", label: "Vynecháno" },
  };

  const { color, label } = variants[status];
  return <Badge className={color}>{label}</Badge>;
}

function StatsCard({
  stats,
  isLoading,
}: {
  stats: ImportStats | undefined;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {[...new Array(5)].map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholder items have no stable key
          <Card className="animate-pulse" key={i}>
            <CardContent className="pt-4">
              <div className="h-8 w-16 rounded bg-muted-strong" />
              <div className="mt-2 h-4 w-12 rounded bg-muted-strong" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl">{stats?.total || 0}</div>
          <div className="text-muted-foreground text-sm">Celkem</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl text-warning">
            {stats?.pending || 0}
          </div>
          <div className="text-muted-foreground text-sm">Čeká</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl text-success">
            {stats?.imported || 0}
          </div>
          <div className="text-muted-foreground text-sm">Na webu</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl text-danger">
            {stats?.failed || 0}
          </div>
          <div className="text-muted-foreground text-sm">Chyba</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl text-muted-foreground">
            {stats?.skipped || 0}
          </div>
          <div className="text-muted-foreground text-sm">Vynecháno</div>
        </CardContent>
      </Card>
    </div>
  );
}

function JobRow({
  job,
  onReimport,
  onDelete,
  isReimporting,
  isDeleting,
}: {
  job: ImportedJob;
  onReimport: (id: string) => void;
  onDelete: (id: string) => void;
  isReimporting: boolean;
  isDeleting: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const rawData = job.raw_data as {
    sourceUrl?: string;
    salaryText?: string;
    category?: string;
    duration?: string;
    accommodation?: boolean;
    tags?: string[];
  };

  return (
    <div className="border-b">
      {/* biome-ignore lint/a11y/useSemanticElements: interactive expandable row with keyboard support */}
      <div
        className="flex cursor-pointer items-center gap-4 p-4 hover:bg-muted"
        onClick={() => setExpanded(!expanded)}
        onKeyDown={(e) => e.key === "Enter" && setExpanded(!expanded)}
        role="button"
        tabIndex={0}
      >
        <div className="flex-1">
          <div className="font-medium">{job.title}</div>
          <div className="text-muted-foreground text-sm">
            {job.company} • {job.location}
          </div>
        </div>
        <StatusBadge status={job.status} />
        <div className="text-muted-foreground text-sm">
          {czechDate(job.imported_at)}
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
      </div>
      {expanded && (
        <div className="border-t bg-muted p-4">
          <div className="mb-4 grid gap-4 md:grid-cols-2">
            <div>
              <div className="mb-1 text-muted-foreground text-xs uppercase">
                Zdroj
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm">{job.source}</span>
                {rawData.sourceUrl && (
                  <a
                    className="text-primary hover:underline"
                    href={rawData.sourceUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
            <div>
              <div className="mb-1 text-muted-foreground text-xs uppercase">
                Číslo u zdroje
              </div>
              <div className="font-mono text-sm">{job.external_id}</div>
            </div>
            {rawData.category && (
              <div>
                <div className="mb-1 text-muted-foreground text-xs uppercase">
                  Obor
                </div>
                <div className="text-sm">{rawData.category}</div>
              </div>
            )}
            {rawData.salaryText && (
              <div>
                <div className="mb-1 text-muted-foreground text-xs uppercase">
                  Mzda
                </div>
                <div className="text-sm">{rawData.salaryText}</div>
              </div>
            )}
          </div>

          {job.description && (
            <div className="mb-4">
              <div className="mb-1 text-muted-foreground text-xs uppercase">
                Popis
              </div>
              <div className="max-h-32 overflow-y-auto rounded bg-card p-2 text-sm">
                {job.description.slice(0, 500)}
                {job.description.length > 500 && "..."}
              </div>
            </div>
          )}

          {rawData.tags && rawData.tags.length > 0 && (
            <div className="mb-4">
              <div className="mb-1 text-muted-foreground text-xs uppercase">
                Štítky
              </div>
              <div className="flex flex-wrap gap-1">
                {rawData.tags.map((tag: string) => (
                  <Badge className="text-xs" key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {job.error_message && (
            <div className="mb-4 rounded bg-danger-soft p-2 text-danger text-sm">
              <strong>Chyba:</strong> {job.error_message}
            </div>
          )}

          <div className="flex gap-2">
            {(job.status === "pending" ||
              job.status === "failed" ||
              job.status === "skipped") && (
              <Button
                disabled={isReimporting}
                onClick={(e) => {
                  e.stopPropagation();
                  onReimport(job.id);
                }}
                size="sm"
              >
                {isReimporting ? (
                  <RefreshCw className="mr-1 h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="mr-1 h-3 w-3" />
                )}
                Importovat
              </Button>
            )}
            {job.status === "imported" && job.job_id && (
              <Button asChild size="sm" variant="outline">
                <a href={`/marketplace/jobs/${job.job_id}`}>
                  <ExternalLink className="mr-1 h-3 w-3" />
                  Otevřít na webu
                </a>
              </Button>
            )}
            <Button
              disabled={isDeleting}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(job.id);
              }}
              size="sm"
              variant="destructive"
            >
              {isDeleting ? (
                <RefreshCw className="mr-1 h-3 w-3 animate-spin" />
              ) : (
                <Trash2 className="mr-1 h-3 w-3" />
              )}
              Smazat
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ImportedJobsPage() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Queries
  const {
    data: jobs,
    isLoading: jobsLoading,
    refetch: refetchJobs,
  } = useQuery({
    queryKey: ["imported-jobs", statusFilter, searchQuery],
    queryFn: () =>
      getImportedJobs({
        status:
          statusFilter !== "all"
            ? (statusFilter as ImportedJob["status"])
            : undefined,
        search: searchQuery || undefined,
        limit: 100,
      }),
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["imported-jobs-stats"],
    queryFn: getImportStats,
  });

  // Mutations
  const reimportMutation = useMutation({
    mutationFn: (id: string) => reimportJob(id, currentUser?.id || ""),
    onSuccess: (result) => {
      if (result.success) {
        toast.success("Importováno");
        queryClient.invalidateQueries({ queryKey: ["imported-jobs"] });
        queryClient.invalidateQueries({ queryKey: ["imported-jobs-stats"] });
        queryClient.invalidateQueries({ queryKey: ["jobs"] });
      } else {
        toast.error(result.error || "Import se nepovedl");
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Import se nepovedl"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteImportedJob,
    onSuccess: () => {
      toast.success("Záznam smazán");
      queryClient.invalidateQueries({ queryKey: ["imported-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["imported-jobs-stats"] });
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Smazání se nepovedlo"
      );
    },
  });

  return (
    <AdminPage
      intro="Nabídky stažené z jiných webů. Stahují se samy jednou denně."
      title="Importované práce"
    >
      {/* Stats */}
      <div className="mb-8">
        <StatsCard isLoading={statsLoading} stats={stats} />
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex-1">
              <div className="relative">
                <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 text-muted-foreground" />
                <input
                  className="w-full rounded-md border py-2 pr-4 pl-10"
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Hledat název, firmu nebo místo"
                  type="text"
                  value={searchQuery}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select onValueChange={setStatusFilter} value={statusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Stav" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Všechny stavy</SelectItem>
                  <SelectItem value="pending">Čeká</SelectItem>
                  <SelectItem value="imported">Na webu</SelectItem>
                  <SelectItem value="failed">Chyba</SelectItem>
                  <SelectItem value="skipped">Vynecháno</SelectItem>
                </SelectContent>
              </Select>
              <Button
                disabled={jobsLoading}
                onClick={() => refetchJobs()}
                size="sm"
                variant="outline"
              >
                <RefreshCw
                  className={`mr-1 h-4 w-4 ${jobsLoading ? "animate-spin" : ""}`}
                />
                Načíst znovu
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Jobs list */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Nabídky ({jobs?.length || 0})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 max-sm:p-0">
          {jobsLoading && (
            <div className="p-8 text-center">
              <RefreshCw className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
              <p className="mt-2 text-muted-foreground">Načítám...</p>
            </div>
          )}
          {!jobsLoading && jobs && jobs.length > 0 && (
            <div className="divide-y">
              {jobs.map((job) => (
                <JobRow
                  isDeleting={deleteMutation.isPending}
                  isReimporting={reimportMutation.isPending}
                  job={job}
                  key={job.id}
                  onDelete={(id) => {
                    if (
                      // biome-ignore lint/suspicious/noAlert: admin confirmation dialog
                      window.confirm("Smazat záznam o importu?")
                    ) {
                      deleteMutation.mutate(id);
                    }
                  }}
                  onReimport={(id) => reimportMutation.mutate(id)}
                />
              ))}
            </div>
          )}
          {!jobsLoading && (!jobs || jobs.length === 0) && (
            <div className="p-8 text-center">
              <Download className="mx-auto h-12 w-12 text-night-muted" />
              <h3 className="mt-4 font-medium">Nic tu není</h3>
              <p className="mt-2 text-muted-foreground">
                Nové nabídky se objeví po dalším stažení.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminPage>
  );
}
