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
import { SEOHead } from "@/components/seo/seo-head";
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
import { formatDate } from "@/utils/format-date";

function StatusBadge({ status }: { status: ImportedJob["status"] }) {
  const variants: Record<
    ImportedJob["status"],
    { color: string; label: string }
  > = {
    pending: { color: "bg-warning-soft text-warning", label: "Pending" },
    imported: { color: "bg-success-soft text-success", label: "Imported" },
    failed: { color: "bg-danger-soft text-danger", label: "Failed" },
    skipped: { color: "bg-muted text-foreground", label: "Skipped" },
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
          <div className="text-muted-foreground text-sm">Total</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl text-warning">
            {stats?.pending || 0}
          </div>
          <div className="text-muted-foreground text-sm">Pending</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl text-success">
            {stats?.imported || 0}
          </div>
          <div className="text-muted-foreground text-sm">Imported</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl text-danger">
            {stats?.failed || 0}
          </div>
          <div className="text-muted-foreground text-sm">Failed</div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="font-bold text-2xl text-muted-foreground">
            {stats?.skipped || 0}
          </div>
          <div className="text-muted-foreground text-sm">Skipped</div>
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
          {formatDate(job.imported_at)}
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
                Source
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
                External ID
              </div>
              <div className="font-mono text-sm">{job.external_id}</div>
            </div>
            {rawData.category && (
              <div>
                <div className="mb-1 text-muted-foreground text-xs uppercase">
                  Category
                </div>
                <div className="text-sm">{rawData.category}</div>
              </div>
            )}
            {rawData.salaryText && (
              <div>
                <div className="mb-1 text-muted-foreground text-xs uppercase">
                  Salary
                </div>
                <div className="text-sm">{rawData.salaryText}</div>
              </div>
            )}
          </div>

          {job.description && (
            <div className="mb-4">
              <div className="mb-1 text-muted-foreground text-xs uppercase">
                Description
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
                Tags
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
              <strong>Error:</strong> {job.error_message}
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
                Import Now
              </Button>
            )}
            {job.status === "imported" && job.job_id && (
              <Button asChild size="sm" variant="outline">
                <a href={`/marketplace/jobs/${job.job_id}`}>
                  <ExternalLink className="mr-1 h-3 w-3" />
                  View Job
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
              Delete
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
        toast.success("Job imported successfully");
        queryClient.invalidateQueries({ queryKey: ["imported-jobs"] });
        queryClient.invalidateQueries({ queryKey: ["imported-jobs-stats"] });
        queryClient.invalidateQueries({ queryKey: ["jobs"] });
      } else {
        toast.error(result.error || "Failed to import job");
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Import failed");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteImportedJob,
    onSuccess: () => {
      toast.success("Import record deleted");
      queryClient.invalidateQueries({ queryKey: ["imported-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["imported-jobs-stats"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Delete failed");
    },
  });

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <SEOHead
        description="Manage imported job listings."
        noIndex={true}
        title="Admin: Imported Jobs"
      />
      <div className="mb-8">
        <h1 className="font-bold text-3xl">Job Imports</h1>
        <p className="mt-2 text-muted-foreground">
          Manage jobs imported from external sources like BackpackerBoard
        </p>
      </div>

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
                  placeholder="Search by title, company, or location..."
                  type="text"
                  value={searchQuery}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select onValueChange={setStatusFilter} value={statusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="imported">Imported</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="skipped">Skipped</SelectItem>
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
                Refresh
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Jobs list */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Imported Jobs ({jobs?.length || 0})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {jobsLoading && (
            <div className="p-8 text-center">
              <RefreshCw className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
              <p className="mt-2 text-muted-foreground">Loading imports...</p>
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
                      window.confirm(
                        "Are you sure you want to delete this import record?"
                      )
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
              <h3 className="mt-4 font-medium">No imported jobs</h3>
              <p className="mt-2 text-muted-foreground">
                Run the import script to fetch jobs from external sources.
              </p>
              <div className="mt-4 rounded bg-muted p-4">
                <code className="text-sm">
                  cd scripts/backpackerboard-scraper && npm run import
                </code>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Import instructions */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>How to Import Jobs</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-inside list-decimal space-y-2 text-sm">
            <li>
              Navigate to the scraper directory:{" "}
              <code className="rounded bg-muted px-2 py-0.5">
                cd scripts/backpackerboard-scraper
              </code>
            </li>
            <li>
              Install dependencies:{" "}
              <code className="rounded bg-muted px-2 py-0.5">
                npm install && npx playwright install chromium
              </code>
            </li>
            <li>
              Set environment variables (SUPABASE_URL,
              SUPABASE_SERVICE_ROLE_KEY, IMPORT_AUTHOR_ID)
            </li>
            <li>
              Run a test import:{" "}
              <code className="rounded bg-muted px-2 py-0.5">
                npm run import:test
              </code>
            </li>
            <li>
              Run full import:{" "}
              <code className="rounded bg-muted px-2 py-0.5">
                npm run import
              </code>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
