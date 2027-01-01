import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Unplug } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPage, Choices, ListState } from "@/components/admin/admin-page";
import { czechTime } from "@/components/admin/admin-texts";
import { SeoChangeEffects } from "@/components/admin/seo-change-effects";
import { SeoCopy } from "@/components/admin/seo-copy";
import { ChangeTable, FindingList } from "@/components/admin/seo-findings";
import { SeoSearch } from "@/components/admin/seo-search";
import { SeoSpeedPart } from "@/components/admin/seo-speed";
import {
  AREAS,
  type Area,
  NOT_CONNECTED,
  problemText,
} from "@/components/admin/seo-texts";
import { SeoVisitsPart } from "@/components/admin/seo-visits";
import { EmptyState } from "@/components/common/empty-state";
import { Card } from "@/components/ui/card";
import {
  getSeoState,
  ignoreSeoFinding,
  SEO_SOURCES,
  type SeoFinding,
  type SeoSource,
  type SeoState,
} from "@/services/admin/seo-service";

const FILTERS = [
  "all",
  "technical",
  "search",
  "content",
  "conversion",
] as const;
type Filter = (typeof FILTERS)[number];
const NAMES: Record<Filter, string> = { all: "Vše", ...AREAS };
const KEY = ["admin", "seo"];
/** The check runs once a week; two days of patience. */
const FRESH_MS = 9 * 24 * 60 * 60 * 1000;

const SOURCES: Record<SeoSource, { name: string; job: string }> = {
  pages: { name: "Kontrola vlastních stránek", job: "SEO check" },
  search: { name: "Návštěvy ze Search Console", job: "SEO search" },
  index: { name: "Stav stránek v Googlu", job: "SEO search" },
  analytics: { name: "Návštěvy z Google Analytics", job: "SEO analytics" },
  speed: { name: "Rychlost stránek", job: "SEO speed" },
};

function Source({ source, state }: { source: SeoSource; state: SeoState }) {
  const { last, good } = state.runs[source];
  const { name, job } = SOURCES[source];
  const old = good && Date.now() - Date.parse(good.started_at) > FRESH_MS;
  return (
    <li className="space-y-1">
      <p>
        <strong>{name}:</strong>{" "}
        {good ? `naposledy ${czechTime(good.started_at)}` : "zatím neproběhlo"}
      </p>
      {last?.problem && (
        <p className="text-danger" role="status">
          Poslední pokus {czechTime(last.started_at)} se nepovedl.{" "}
          {problemText(last.problem)}
          {good && " Zobrazují se výsledky z posledního povedeného."}
        </p>
      )}
      {old && !last?.problem && (
        <p className="text-danger" role="status">
          Data jsou starší než týden. Podívejte se v GitHubu do Actions na úlohu{" "}
          {job}.
        </p>
      )}
    </li>
  );
}

function Findings({ state, filter }: { state: SeoState; filter: Filter }) {
  const client = useQueryClient();
  const ignore = useMutation({
    mutationFn: ({ id, ignored }: { id: number; ignored: boolean }) =>
      ignoreSeoFinding(id, ignored),
    onError: () => toast.error("Nepovedlo se. Načtěte stránku znovu."),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
  const good: Record<Filter, unknown> = {
    all: state.runs.pages.good,
    technical: state.runs.pages.good,
    content: state.runs.pages.good,
    search: state.runs.search.good ?? state.runs.index.good,
    conversion: state.runs.analytics.good,
  };
  if ((filter === "search" || filter === "conversion") && !good[filter]) {
    return <EmptyState icon={Unplug} title={NOT_CONNECTED[filter]} />;
  }
  const shown = state.findings.filter(
    ({ area }) => filter === "all" || area === (filter satisfies Area)
  );
  const open = shown.filter(({ ignored_at }) => !ignored_at);
  const aside = shown.filter(({ ignored_at }) => ignored_at);
  const onIgnore = ({ id }: SeoFinding, ignored: boolean) =>
    ignore.mutate({ id, ignored });
  return (
    <>
      {open.length === 0 ? (
        <p>
          {good[filter]
            ? "Poslední kontrola tu nic nenašla."
            : "Výsledky se objeví po první kontrole."}
        </p>
      ) : (
        <>
          <SeoCopy findings={open} runs={state.runs} />
          <FindingList
            busy={ignore.isPending}
            findings={open}
            label="Co udělat"
            onIgnore={onIgnore}
          />
        </>
      )}
      {aside.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer content-center font-medium">
            Odložené ({aside.length})
          </summary>
          <FindingList
            busy={ignore.isPending}
            findings={aside}
            label="Odložené"
            onIgnore={onIgnore}
          />
        </details>
      )}
    </>
  );
}

const SeoPage: React.FC = () => {
  const [filter, setFilter] = useState<Filter>("all");
  const query = useQuery({ queryKey: KEY, queryFn: getSeoState });
  const state = query.data;
  return (
    <AdminPage
      filters={
        <Choices
          label="Oblast"
          names={NAMES}
          onChange={setFilter}
          options={FILTERS}
          value={filter}
        />
      }
      intro="Co našim stránkám brání ve vyhledávání a co s tím. P0 je nejnaléhavější. Kde chybí data o návštěvách, je vždy P3."
      title="Vyhledávače"
    >
      <ListState empty={false} query={query} />
      {state && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-semibold text-xl">Co udělat</h2>
            <Findings filter={filter} state={state} />
          </section>
          {filter === "technical" && <SeoSpeedPart runs={state.runs} />}
          {filter === "search" && <SeoSearch runs={state.runs} />}
          {filter === "conversion" && <SeoVisitsPart runs={state.runs} />}
          <section className="space-y-3">
            <h2 className="font-semibold text-xl">Zdroje dat</h2>
            <Card className="p-4 text-sm sm:p-4">
              <ul className="space-y-3">
                {SEO_SOURCES.map((source) => (
                  <Source key={source} source={source} state={state} />
                ))}
              </ul>
            </Card>
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold text-xl">Změny na stránkách</h2>
            {state.changes.length > 0 ? (
              <>
                <SeoChangeEffects />
                <details>
                  <summary className="min-h-11 cursor-pointer content-center font-medium">
                    Jednotlivé změny
                  </summary>
                  <ChangeTable changes={state.changes} />
                </details>
              </>
            ) : (
              <p>
                Zatím žádné. Zapisují se samy, když se od minulé kontroly změní
                titulek, popis nebo dostupnost stránky.
              </p>
            )}
          </section>
        </div>
      )}
    </AdminPage>
  );
};

export default SeoPage;
