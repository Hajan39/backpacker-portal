import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { getOverview, type Overview } from "@/services/admin/admin-service";

type Waiting = keyof Overview["waiting"];
const PAGES: [to: string, label: string, waiting?: Waiting][] = [
  ["/admin", "Přehled"],
  ["/admin/approvals", "Ke schválení", "posts"],
  ["/admin/reports", "Nahlášení", "reports"],
  ["/admin/content", "Obsah"],
  ["/admin/members", "Členové"],
  ["/admin/messages", "Zprávy z webu", "messages"],
  ["/admin/feedback", "Zpětná vazba", "feedback"],
  ["/admin/employer-checks", "Ověření firem", "employer_checks"],
  ["/admin/employer-reviews", "Recenze firem", "employer_reviews"],
  ["/admin/boosts", "Placené inzeráty", "payments"],
  ["/admin/imports", "Importované práce"],
  ["/admin/log", "Záznam zásahů"],
  ["/admin/security", "Zabezpečení"],
  ["/admin/setup", "Nastavení webu"],
];

/** Between the pages of the administration, with what waits on each. */
export function AdminNav() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: getOverview,
  });
  const current = PAGES.filter(
    ([to]) => path === to || (to !== "/admin" && path.startsWith(`${to}/`))
  ).at(-1);
  const links = PAGES.map(([to, label, waiting]) => {
    const count = waiting ? (data?.waiting[waiting] ?? 0) : 0;
    return (
      <Link
        aria-current={to === current?.[0] ? "page" : undefined}
        className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm ${
          to === current?.[0]
            ? "bg-primary-soft font-semibold text-primary"
            : "text-foreground hover:bg-muted"
        }`}
        key={to}
        to={to}
      >
        {label}
        {count > 0 && (
          <span className="rounded-full bg-danger-soft px-2 py-0.5 font-semibold text-danger text-xs">
            {count}
          </span>
        )}
      </Link>
    );
  });
  return (
    <nav aria-label="Administrace" className="mb-6">
      {/* Fourteen links would fill the screen of a phone. */}
      <details className="group rounded-xl border bg-card sm:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 font-medium">
          {current?.[1] ?? "Administrace"}
          <ChevronDown
            aria-hidden="true"
            className="size-5 group-open:rotate-180"
          />
        </summary>
        <div className="flex flex-col border-t p-2">{links}</div>
      </details>
      <div className="hidden flex-wrap gap-1 rounded-xl border bg-card p-2 sm:flex">
        {links}
      </div>
    </nav>
  );
}
