import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Menu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getOverview } from "@/services/admin/admin-service";
import { type AdminPageLink, OVERVIEW, SECTORS } from "./admin-pages";

const ALL = [OVERVIEW, ...SECTORS.flatMap(({ pages }) => pages)];

function Count({ value }: { value: number }) {
  return value > 0 ? (
    <Badge className="bg-danger-soft text-danger">{value}</Badge>
  ) : null;
}

/** Between the pages of the administration, with what waits on each. */
export function AdminNav() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: getOverview,
  });
  const current = ALL.find(
    ({ to }) => path === to || (to !== "/admin" && path.startsWith(`${to}/`))
  );
  const countOf = ({ waiting }: AdminPageLink) =>
    waiting ? (data?.waiting[waiting.key] ?? 0) : 0;
  const item = (page: AdminPageLink) => (
    <li key={page.to}>
      <Link
        aria-current={page === current ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm lg:min-h-9",
          page === current
            ? "bg-primary-soft font-semibold text-primary"
            : "text-foreground hover:bg-muted"
        )}
        to={page.to}
      >
        <page.icon aria-hidden="true" className="size-4 shrink-0" />
        <span className="grow">{page.label}</span>
        <Count value={countOf(page)} />
      </Link>
    </li>
  );
  const pages = (
    <div className="space-y-4">
      <ul>{item(OVERVIEW)}</ul>
      {SECTORS.map((sector) => (
        <div key={sector.title}>
          <p
            aria-hidden="true"
            className="px-3 pb-1 font-medium text-muted-foreground text-xs"
          >
            {sector.title}
          </p>
          <ul aria-label={sector.title}>{sector.pages.map(item)}</ul>
        </div>
      ))}
    </div>
  );
  return (
    <nav aria-label="Administrace" className="lg:w-56 lg:shrink-0">
      {/* All the links would fill the screen of a phone. */}
      <Card className="p-0 sm:p-0 lg:hidden">
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer items-center gap-3 px-4 font-medium">
            <Menu aria-hidden="true" className="size-5" />
            <span className="grow">Administrace</span>
            <Count value={ALL.reduce((sum, page) => sum + countOf(page), 0)} />
            <ChevronDown
              aria-hidden="true"
              className="size-5 group-open:rotate-180"
            />
          </summary>
          <div className="border-t p-2">{pages}</div>
        </details>
      </Card>
      <div className="hidden lg:sticky lg:top-24 lg:block">{pages}</div>
    </nav>
  );
}
