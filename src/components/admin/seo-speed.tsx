import { useQuery } from "@tanstack/react-query";
import { ListState } from "@/components/admin/admin-page";
import {
  AdminCell,
  AdminRow,
  AdminTable,
} from "@/components/admin/admin-table";
import { number } from "@/components/admin/seo-numbers";
import {
  getSeoSpeed,
  type SeoSpeed,
  type SeoSpeedTotals,
  type SeoState,
} from "@/services/admin/seo-service";

const seconds = (ms: number) => `${number(ms / 1000, 1)} s`;

/** What is not known is left out, so that it does not look like a zero. */
function realText(real: SeoSpeedTotals["site"]): string | null {
  const parts = [
    real.real_shown_ms !== null && `obsah do ${seconds(real.real_shown_ms)}`,
    real.real_answer_ms !== null &&
      `odezva do ${number(real.real_answer_ms)} ms`,
    real.real_shift !== null && `posun ${number(real.real_shift, 2)}`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

function Page({ row }: { row: SeoSpeed }) {
  return (
    <AdminRow>
      <AdminCell label="Stránka">
        <a
          className="wrap-anywhere inline-block min-h-6 text-primary underline underline-offset-2"
          href={row.path}
        >
          {row.path}
        </a>
      </AdminCell>
      <AdminCell label="Hlavní obsah v testu">
        {seconds(row.test_shown_ms)}
      </AdminCell>
      <AdminCell label="Body ze 100">{number(row.test_score)}</AdminCell>
      <AdminCell label="Skuteční návštěvníci">
        {realText(row) ?? "málo dat"}
      </AdminCell>
    </AdminRow>
  );
}

/** How fast a few of our pages open. Nothing until the first good run. */
export function SeoSpeedPart({ runs }: { runs: SeoState["runs"] }) {
  const good = runs.speed.good;
  const query = useQuery({
    queryKey: ["admin", "seo", "speed", good?.started_at],
    queryFn: () => getSeoSpeed(good?.started_at ?? ""),
    enabled: Boolean(good),
  });
  if (!good) {
    return null;
  }
  // Saved by scripts/seo/speed.ts; the database says only that it is JSON.
  const { site } = good.totals as SeoSpeedTotals;
  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-xl">Rychlost stránek</h2>
      <p className="text-sm">
        {realText(site)
          ? `Třem ze čtyř skutečných návštěv celého webu se ukáže: ${realText(site)}. Dobré je do 2,5 s, 200 ms a 0,1.`
          : "Google zatím nemá dost skutečných návštěv našeho webu. Test na slabším telefonu je jen orientační a pokaždé vyjde trochu jinak."}
      </p>
      <ListState empty={query.data?.length === 0} query={query} />
      {query.data && query.data.length > 0 && (
        <AdminTable
          head={[
            "Stránka",
            "Hlavní obsah v testu",
            "Body ze 100",
            "Skuteční návštěvníci",
          ]}
          label="Rychlost stránek"
        >
          {query.data.map((row) => (
            <Page key={row.path} row={row} />
          ))}
        </AdminTable>
      )}
    </section>
  );
}
