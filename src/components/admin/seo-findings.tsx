import {
  AdminCell,
  AdminRow,
  AdminTable,
} from "@/components/admin/admin-table";
import { czechDate } from "@/components/admin/admin-texts";
import {
  EFFECTS,
  FIELDS,
  ruleTexts,
  SECTIONS,
} from "@/components/admin/seo-texts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { SeoChange, SeoFinding } from "@/services/admin/seo-service";

const LINK =
  "inline-block min-h-6 text-primary underline underline-offset-2 wrap-anywhere";
const number = (value: number) => value.toLocaleString("cs");

type FindingProps = {
  finding: SeoFinding;
  busy: boolean;
  onIgnore: (ignored: boolean) => void;
};

function Finding({ finding, busy, onIgnore }: FindingProps) {
  const { title, why, todo } = ruleTexts(finding.rule);
  const effect = EFFECTS[finding.effect];
  const ignored = finding.ignored_at !== null;
  return (
    <li>
      <Card className="gap-3 p-4 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-sm">P{finding.priority}</strong>
          <Badge variant={effect?.variant}>{effect?.label}</Badge>
          <span className="text-muted-foreground text-sm">
            {number(finding.pages)} z {number(finding.total)}{" "}
            {SECTIONS[finding.section]}
          </span>
        </div>
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm">{why}</p>
        <p className="text-sm">
          <strong>Co udělat:</strong> {todo}
        </p>
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer content-center">
            Příklady
          </summary>
          <ul className="space-y-2">
            {finding.examples.map((path) => (
              <li key={path}>
                <a className={LINK} href={path}>
                  {path}
                </a>
              </li>
            ))}
          </ul>
        </details>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-muted-foreground text-sm">
            Poprvé {czechDate(finding.first_seen)}
          </span>
          <Button
            disabled={busy}
            onClick={() => onIgnore(!ignored)}
            type="button"
            variant="outline"
          >
            {ignored ? "Vrátit" : "Odložit"}
          </Button>
        </div>
      </Card>
    </li>
  );
}

export const FindingList = ({
  label,
  findings,
  busy,
  onIgnore,
}: {
  label: string;
  findings: SeoFinding[];
  busy: boolean;
  onIgnore: (finding: SeoFinding, ignored: boolean) => void;
}) => (
  <ul aria-label={label} className="space-y-3">
    {findings.map((finding) => (
      <Finding
        busy={busy}
        finding={finding}
        key={finding.id}
        onIgnore={(ignored) => onIgnore(finding, ignored)}
      />
    ))}
  </ul>
);

const YES_NO: Record<string, string> = { true: "ano", false: "ne" };

export const ChangeTable = ({ changes }: { changes: SeoChange[] }) => (
  <AdminTable
    head={["Kdy", "Stránka", "Co", "Předtím", "Teď"]}
    label="Změny na stránkách"
  >
    {changes.map(({ id, seen_at, path, field, before, after }) => (
      <AdminRow key={id}>
        <AdminCell label="Kdy">{czechDate(seen_at)}</AdminCell>
        <AdminCell label="Stránka">
          <a className={LINK} href={path}>
            {path}
          </a>
        </AdminCell>
        <AdminCell label="Co">{FIELDS[field] ?? field}</AdminCell>
        <AdminCell label="Předtím">{YES_NO[before] ?? before}</AdminCell>
        <AdminCell label="Teď">{YES_NO[after] ?? after}</AdminCell>
      </AdminRow>
    ))}
  </AdminTable>
);
