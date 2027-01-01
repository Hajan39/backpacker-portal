import { useQuery } from "@tanstack/react-query";
import { ListState } from "@/components/admin/admin-page";
import {
  AdminCell,
  AdminRow,
  AdminTable,
} from "@/components/admin/admin-table";
import { number, percent, SeoTotalCards } from "@/components/admin/seo-numbers";
import {
  getSeoLandings,
  type SeoState,
  type SeoVisits,
  type SeoVisitTotals,
} from "@/services/admin/seo-service";

const MEASURES: [string, (numbers: SeoVisits) => string][] = [
  ["Návštěvy", ({ visits }) => number(visits)],
  ["Registrace", ({ sign_ups }) => number(sign_ups)],
  ["Odpovědi a zájem", ({ answers }) => number(answers)],
  [
    "Podíl návštěv",
    ({ visits, sign_ups, answers }) => percent(sign_ups + answers, visits),
  ],
];

/** What people from search engines do here. Nothing until the first good run. */
export function SeoVisitsPart({ runs }: { runs: SeoState["runs"] }) {
  const query = useQuery({
    queryKey: ["admin", "seo", "visits"],
    queryFn: getSeoLandings,
    enabled: Boolean(runs.analytics.good),
  });
  if (!runs.analytics.good) {
    return null;
  }
  // Saved by scripts/seo/analytics.ts; the database says only that it is JSON.
  const totals = runs.analytics.good.totals as SeoVisitTotals;
  return (
    <section className="space-y-6">
      <div className="space-y-3">
        <h2 className="font-semibold text-xl">Co lidé z vyhledávání udělají</h2>
        <p className="text-sm">
          Jen lidé, kteří povolili analytické cookies. Skutečná čísla jsou
          vyšší, hodí se proto k porovnání. Odpovědi a zájem jsou reakce na
          nabídku práce, zpráva prodávajícímu, nabídka ceny a žádost o půjčení.
        </p>
      </div>
      <SeoTotalCards measures={MEASURES} totals={totals} />
      <div className="space-y-3">
        <h3 className="font-semibold text-lg">Kde návštěvy začínají</h3>
        <ListState empty={query.data?.length === 0} query={query} />
        {query.data && query.data.length > 0 && (
          <AdminTable
            head={["Stránka", "Návštěvy", "Registrace", "Odpovědi a zájem"]}
            label="Kde návštěvy začínají"
          >
            {query.data.map((row) => (
              <AdminRow key={row.path}>
                <AdminCell label="Stránka">
                  <a
                    className="wrap-anywhere inline-block min-h-6 text-primary underline underline-offset-2"
                    href={row.path}
                  >
                    {row.path}
                  </a>
                </AdminCell>
                <AdminCell label="Návštěvy">{number(row.visits)}</AdminCell>
                <AdminCell label="Registrace">{number(row.sign_ups)}</AdminCell>
                <AdminCell label="Odpovědi a zájem">
                  {number(row.answers)}
                </AdminCell>
              </AdminRow>
            ))}
          </AdminTable>
        )}
      </div>
    </section>
  );
}
