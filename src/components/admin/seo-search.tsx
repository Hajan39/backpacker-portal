import { useQuery } from "@tanstack/react-query";
import { ListState } from "@/components/admin/admin-page";
import {
  AdminCell,
  AdminRow,
  AdminTable,
} from "@/components/admin/admin-table";
import { czechDate } from "@/components/admin/admin-texts";
import {
  INDEX_STATES,
  JOB_GROUPS,
  JOB_KINDS,
  PARTS,
  SECTIONS,
} from "@/components/admin/seo-texts";
import { Card } from "@/components/ui/card";
import {
  getSeoJobGroups,
  getSeoSummary,
  type SeoNumbers,
  type SeoState,
  type SeoTotals,
} from "@/services/admin/seo-service";

const number = (value: number, digits = 0) =>
  value.toLocaleString("cs", { maximumFractionDigits: digits });
/** How many of those who saw us in the results came. */
const rate = ({ clicks, impressions }: SeoNumbers) =>
  impressions > 0 ? `${number((100 * clicks) / impressions, 1)} %` : "–";
const position = ({ position: value, impressions }: SeoNumbers) =>
  impressions > 0 ? number(value, 1) : "–";

const MEASURES: [string, (numbers: SeoNumbers) => string][] = [
  ["Kliknutí", ({ clicks }) => number(clicks)],
  ["Zobrazení", ({ impressions }) => number(impressions)],
  ["Míra prokliku", rate],
  ["Průměrná pozice", position],
];

function Totals({ totals }: { totals: SeoTotals }) {
  return (
    <div className="space-y-2">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {MEASURES.map(([name, show]) => (
          <Card className="gap-1 p-4 sm:p-4" key={name}>
            <dt className="text-muted-foreground text-sm">{name}</dt>
            <dd className="font-semibold text-xl">{show(totals.now)}</dd>
            <dd className="text-muted-foreground text-sm">
              předtím {show(totals.before)}
            </dd>
          </Card>
        ))}
      </dl>
      <p className="text-muted-foreground text-sm">
        {czechDate(totals.from)} až {czechDate(totals.to)}, srovnání s 28 dny
        předtím. Google dokončuje čísla se zpožděním tří dnů.
      </p>
    </div>
  );
}

type Shown = SeoNumbers & { name: string; path?: string };

function ShownTable({
  title,
  first,
  rows,
}: {
  title: string;
  first: string;
  rows: Shown[];
}) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold text-lg">{title}</h3>
      {rows.length === 0 ? (
        <p>Zatím nic.</p>
      ) : (
        <AdminTable
          head={[first, ...MEASURES.map(([name]) => name)]}
          label={title}
        >
          {rows.map((row) => (
            <AdminRow key={row.name}>
              <AdminCell label={first}>
                {row.path ? (
                  <a
                    className="wrap-anywhere inline-block min-h-6 text-primary underline underline-offset-2"
                    href={row.path}
                  >
                    {row.name}
                  </a>
                ) : (
                  <span className="wrap-anywhere">{row.name}</span>
                )}
              </AdminCell>
              {MEASURES.map(([name, show]) => (
                <AdminCell key={name} label={name}>
                  {show(row)}
                </AdminCell>
              ))}
            </AdminRow>
          ))}
        </AdminTable>
      )}
    </section>
  );
}

const byPath = (rows: (SeoNumbers & { path: string })[]): Shown[] =>
  rows.map((row) => ({ ...row, name: row.path }));

/** From this share on the groups say something about all the adverts. */
const ENOUGH_CHECKED = 0.8;

function JobGroups() {
  const query = useQuery({
    queryKey: ["admin", "seo", "jobs"],
    queryFn: getSeoJobGroups,
  });
  const groups = query.data ?? [];
  const ofKind = (kind: string) => groups.filter((row) => row.kind === kind);
  const all = ofKind("source");
  const sum = (key: "pages" | "checked") =>
    all.reduce((total, row) => total + row[key], 0);
  return (
    <section className="space-y-3">
      <h3 className="font-semibold text-lg">
        Které nabídky mají v Googlu smysl
      </h3>
      <ListState empty={query.isSuccess && groups.length === 0} query={query} />
      {groups.length > 0 && (
        <>
          <p className="text-sm">
            Ověřeno {number(sum("checked"))} z {number(sum("pages"))} nabídek.{" "}
            {sum("checked") < ENOUGH_CHECKED * sum("pages") &&
              "To na rozhodnutí o mapě webu ještě nestačí. "}
            Procenta jsou z ověřených, kliknutí za 28 dní.
          </p>
          {Object.entries(JOB_KINDS).map(([kind, title]) => (
            <AdminTable
              head={[
                title,
                "Nabídek",
                "V Googlu",
                "Zobrazeno",
                "S kliknutím",
                "Kliknutí",
              ]}
              key={kind}
              label={title}
            >
              {ofKind(kind).map((row) => (
                <AdminRow key={row.name}>
                  <AdminCell label={title}>
                    {JOB_GROUPS[row.name] ?? row.name}
                  </AdminCell>
                  <AdminCell label="Nabídek">{number(row.pages)}</AdminCell>
                  <AdminCell label="V Googlu">
                    {number(row.indexed)}
                    {row.checked > 0 &&
                      ` (${number((100 * row.indexed) / row.checked)} %)`}
                  </AdminCell>
                  <AdminCell label="Zobrazeno">{number(row.shown)}</AdminCell>
                  <AdminCell label="S kliknutím">
                    {number(row.clicked)}
                  </AdminCell>
                  <AdminCell label="Kliknutí">{number(row.clicks)}</AdminCell>
                </AdminRow>
              ))}
            </AdminTable>
          ))}
        </>
      )}
    </section>
  );
}

function Summary() {
  const query = useQuery({
    queryKey: ["admin", "seo", "search"],
    queryFn: getSeoSummary,
  });
  const summary = query.data;
  return (
    <>
      <ListState empty={false} query={query} />
      {summary && (
        <>
          <section className="space-y-3">
            <h3 className="font-semibold text-lg">Podle částí webu</h3>
            <AdminTable
              head={[
                "Část webu",
                "Celkem",
                "Ověřeno",
                "V Googlu",
                "Zobrazeno",
                "S kliknutím",
              ]}
              label="Podle částí webu"
            >
              {summary.sections.map((row) => (
                <AdminRow key={row.section}>
                  <AdminCell label="Část webu">
                    {PARTS[row.section] ?? row.section}
                  </AdminCell>
                  <AdminCell label="Celkem">{number(row.pages)}</AdminCell>
                  <AdminCell label="Ověřeno">{number(row.checked)}</AdminCell>
                  <AdminCell label="V Googlu">{number(row.indexed)}</AdminCell>
                  <AdminCell label="Zobrazeno">{number(row.shown)}</AdminCell>
                  <AdminCell label="S kliknutím">
                    {number(row.clicked)}
                  </AdminCell>
                </AdminRow>
              ))}
            </AdminTable>
          </section>
          {summary.states.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-semibold text-lg">
                Proč stránky v Googlu nejsou
              </h3>
              <ul className="space-y-2 text-sm">
                {summary.states.map(({ section, state, pages }) => (
                  <li key={`${section} ${state}`}>
                    <strong>{INDEX_STATES[state] ?? state}:</strong>{" "}
                    {number(pages)} {SECTIONS[section] ?? section}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <JobGroups />
          <ShownTable
            first="Stránka"
            rows={byPath(summary.passed)}
            title="Lidé stránky vidí, ale neotevřou"
          />
          <ShownTable
            first="Stránka"
            rows={byPath(summary.pages)}
            title="Stránky, které přivádějí nejvíc lidí"
          />
          <ShownTable
            first="Hledání"
            rows={summary.queries.map((row) => ({ ...row, name: row.query }))}
            title="Co lidé hledali"
          />
        </>
      )}
    </>
  );
}

/** What Google knows about our pages. Nothing until the first run that went well. */
export function SeoSearch({ runs }: { runs: SeoState["runs"] }) {
  if (!(runs.search.good || runs.index.good)) {
    return null;
  }
  // Saved by scripts/seo/search-console.ts; the database says only that it is JSON.
  const totals = runs.search.good?.totals as SeoTotals | undefined;
  return (
    <section className="space-y-6">
      <h2 className="font-semibold text-xl">Jak nás Google ukazuje</h2>
      {totals && <Totals totals={totals} />}
      <Summary />
    </section>
  );
}
