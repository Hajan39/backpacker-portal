import { useQuery } from "@tanstack/react-query";
import { ListState } from "@/components/admin/admin-page";
import {
  AdminCell,
  AdminRow,
  AdminTable,
} from "@/components/admin/admin-table";
import { czechDate } from "@/components/admin/admin-texts";
import { number, percent } from "@/components/admin/seo-numbers";
import { CHANGE_STATES, FIELDS } from "@/components/admin/seo-texts";
import {
  getSeoChangeEffects,
  type SeoChangeEffect,
} from "@/services/admin/seo-service";

/** Numbers only when both windows are complete, half of one would mislead. */
const COMPLETE = ["up", "down", "same", "little"];

function Effect({ row }: { row: SeoChangeEffect }) {
  const complete = COMPLETE.includes(row.state);
  const pair = (before: string, after: string) =>
    complete ? `${before} → ${after}` : "–";
  return (
    <AdminRow>
      <AdminCell label="Kdy">{czechDate(row.seen_on)}</AdminCell>
      <AdminCell label="Co">{FIELDS[row.field] ?? row.field}</AdminCell>
      <AdminCell label="Stránek">{number(row.pages)}</AdminCell>
      <AdminCell label="Kliknutí">
        {pair(number(row.clicks_before), number(row.clicks_after))}
      </AdminCell>
      <AdminCell label="Míra prokliku">
        {pair(
          percent(row.clicks_before, row.impressions_before),
          percent(row.clicks_after, row.impressions_after)
        )}
      </AdminCell>
      <AdminCell label="Registrace">
        {row.sign_ups_before === null || row.sign_ups_after === null
          ? "–"
          : pair(number(row.sign_ups_before), number(row.sign_ups_after))}
      </AdminCell>
      <AdminCell label="Ostatní stránky">
        {pair(number(row.rest_before), number(row.rest_after))}
      </AdminCell>
      <AdminCell label="Výsledek">
        {row.state === "waiting"
          ? `Bude známý ${czechDate(row.known_on)}`
          : (CHANGE_STATES[row.state] ?? row.state)}
      </AdminCell>
    </AdminRow>
  );
}

/** Whether the changes of our pages paid off, four weeks before and after. */
export function SeoChangeEffects() {
  const query = useQuery({
    queryKey: ["admin", "seo", "effects"],
    queryFn: getSeoChangeEffects,
  });
  return (
    <div className="space-y-3">
      <ListState empty={false} query={query} />
      {query.data && query.data.length > 0 && (
        <>
          <p className="text-sm">
            Kliknutí z Googlu 28 dní před změnou a po ní. Výsledek počítá s tím,
            jak se mezitím vedlo ostatním stránkám. Co se změnilo ve stejný
            týden, od sebe nejde oddělit.
          </p>
          <AdminTable
            head={[
              "Kdy",
              "Co",
              "Stránek",
              "Kliknutí",
              "Míra prokliku",
              "Registrace",
              "Ostatní stránky",
              "Výsledek",
            ]}
            label="Co změny přinesly"
          >
            {query.data.map((row) => (
              <Effect key={`${row.seen_on} ${row.field}`} row={row} />
            ))}
          </AdminTable>
        </>
      )}
    </div>
  );
}
