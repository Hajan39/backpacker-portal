import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Unplug } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPage, Choices, ListState } from "@/components/admin/admin-page";
import { czechTime } from "@/components/admin/admin-texts";
import { ChangeTable, FindingList } from "@/components/admin/seo-findings";
import {
  AREAS,
  type Area,
  NOT_CONNECTED,
  problemText,
} from "@/components/admin/seo-texts";
import { EmptyState } from "@/components/common/empty-state";
import { Card } from "@/components/ui/card";
import {
  getSeoState,
  ignoreSeoFinding,
  type SeoFinding,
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

const isConnected = (
  area: Filter
): area is Exclude<Filter, "search" | "conversion"> =>
  area !== "search" && area !== "conversion";

function Source({ state: { lastRun, lastGood } }: { state: SeoState }) {
  const old =
    lastGood && Date.now() - Date.parse(lastGood.started_at) > FRESH_MS;
  return (
    <Card className="gap-2 p-4 text-sm sm:p-4">
      <p>
        <strong>Kontrola vlastních stránek:</strong>{" "}
        {lastGood
          ? `naposledy ${czechTime(lastGood.started_at)}`
          : "zatím neproběhla"}
      </p>
      {lastRun?.problem && (
        <p className="text-danger" role="status">
          Poslední pokus {czechTime(lastRun.started_at)} se nepovedl.{" "}
          {problemText(lastRun.problem)} Níže jsou výsledky z poslední povedené
          kontroly.
        </p>
      )}
      {old && !lastRun?.problem && (
        <p className="text-danger" role="status">
          Data jsou starší než týden. Podívejte se v GitHubu do Actions na úlohu
          SEO check.
        </p>
      )}
      <p className="text-muted-foreground">
        Search Console, Google Analytics a rychlost stránek: nepřipojeno.
      </p>
    </Card>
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
  if (!isConnected(filter)) {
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
          {state.lastGood
            ? "Poslední kontrola tu nic nenašla."
            : "Výsledky se objeví po první kontrole."}
        </p>
      ) : (
        <FindingList
          busy={ignore.isPending}
          findings={open}
          label="Co udělat"
          onIgnore={onIgnore}
        />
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
          <section className="space-y-3">
            <h2 className="font-semibold text-xl">Zdroje dat</h2>
            <Source state={state} />
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold text-xl">Změny na stránkách</h2>
            {state.changes.length > 0 ? (
              <ChangeTable changes={state.changes} />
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
