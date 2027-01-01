import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { seoMaterial } from "@/components/admin/seo-material";
import { Button } from "@/components/ui/button";
import { useCopy } from "@/hooks/use-copy";
import {
  getSeoPageTexts,
  type SeoFinding,
  type SeoState,
} from "@/services/admin/seo-service";

/** Copies the findings for an assistant of one's own. Nothing is sent from here. */
export function SeoCopy({
  findings,
  runs,
}: {
  findings: SeoFinding[];
  runs: SeoState["runs"];
}) {
  const { copied, copy } = useCopy();
  const paths = [...new Set(findings.flatMap(({ examples }) => examples))];
  // Read before the click: a browser lets a page copy only right after it.
  const query = useQuery({
    queryKey: ["admin", "seo", "texts", paths],
    queryFn: () => getSeoPageTexts(paths),
  });
  const Icon = copied ? Check : Copy;
  return (
    <div className="space-y-1">
      <Button
        disabled={query.isPending}
        onClick={() => copy(seoMaterial(findings, query.data ?? [], runs))}
        type="button"
        variant="outline"
      >
        <Icon aria-hidden="true" />
        {copied ? "Zkopírováno" : "Zkopírovat podklady pro AI"}
      </Button>
      <p className="text-muted-foreground text-sm">
        Nálezy, čísla a texty stránek vložte do asistenta, kterého používáte.
        Web sám nic neodesílá a bez vás nic nemění.
      </p>
    </div>
  );
}
