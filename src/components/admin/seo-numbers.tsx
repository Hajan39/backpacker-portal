import { czechDate } from "@/components/admin/admin-texts";
import { Card } from "@/components/ui/card";

export const number = (value: number, digits = 0) =>
  value.toLocaleString("cs", { maximumFractionDigits: digits });
export const percent = (part: number, whole: number) =>
  whole > 0 ? `${number((100 * part) / whole, 1)} %` : "–";

type Totals<Numbers> = {
  from: string;
  to: string;
  now: Numbers;
  before: Numbers;
};

/** The last four weeks next to the four before. */
export function SeoTotalCards<Numbers>({
  totals,
  measures,
}: {
  totals: Totals<Numbers>;
  measures: [string, (numbers: Numbers) => string][];
}) {
  return (
    <div className="space-y-2">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {measures.map(([name, show]) => (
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
