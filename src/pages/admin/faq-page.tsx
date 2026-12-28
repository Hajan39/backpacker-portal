/** Questions on /faq that were added here. The fixed ones are in public/locales. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import { problemOf } from "@/components/admin/admin-texts";
import { FaqForm } from "@/components/admin/faq-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  canPublish,
  type FaqEntry,
  faqIn,
  getAllFaq,
  moveFaq,
  setFaq,
} from "@/services/faq/faq-service";
import { languageName } from "@/utils/story-versions";

type ItemProps = { entry: FaqEntry; first: boolean; last: boolean };

function Item({ entry, first, last }: ItemProps) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const act = useMutation({
    mutationFn: (action: () => Promise<void>) => action(),
    onSuccess: () =>
      Promise.all(
        ["admin-faq", "faq"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      ),
  });
  const text = faqIn(entry.texts, "cs");
  const publishable = canPublish(entry.texts);
  return (
    <Card className="gap-3 p-4 sm:p-4" data-testid="admin-faq">
      <div className="flex items-start gap-3">
        <div className="min-w-0 grow space-y-1" lang={text?.language}>
          <h2 className="wrap-anywhere font-semibold">{text?.question}</h2>
          <p className="wrap-anywhere whitespace-pre-line text-sm">
            {text?.answer}
          </p>
        </div>
        <Badge
          className={
            entry.published
              ? "shrink-0 bg-success-soft text-success"
              : "shrink-0 bg-muted text-foreground"
          }
        >
          {entry.published ? "Na webu" : "Nezveřejněné"}
        </Badge>
      </div>
      <p className="text-muted-foreground text-sm">
        {Object.keys(entry.texts)
          .map((code) => languageName(code, "cs"))
          .join(", ")}
      </p>
      {act.isError && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(act.error)}
        </p>
      )}
      {editing ? (
        <FaqForm
          entry={entry}
          onCancel={() => setEditing(false)}
          onDone={() => setEditing(false)}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {entry.published ? (
            <Button
              disabled={act.isPending}
              onClick={() => act.mutate(() => setFaq(entry, "hidden"))}
              variant="outline"
            >
              Skrýt
            </Button>
          ) : (
            <Button
              disabled={act.isPending || !publishable}
              onClick={() => act.mutate(() => setFaq(entry, "published"))}
            >
              Zveřejnit
            </Button>
          )}
          <Button
            disabled={act.isPending}
            onClick={() => setEditing(true)}
            variant="outline"
          >
            Upravit
          </Button>
          <Button
            aria-label="Posunout výš"
            disabled={act.isPending || first}
            onClick={() => act.mutate(() => moveFaq(entry.id, true))}
            size="icon"
            variant="outline"
          >
            <ArrowUp aria-hidden="true" className="size-4" />
          </Button>
          <Button
            aria-label="Posunout níž"
            disabled={act.isPending || last}
            onClick={() => act.mutate(() => moveFaq(entry.id, false))}
            size="icon"
            variant="outline"
          >
            <ArrowDown aria-hidden="true" className="size-4" />
          </Button>
          <Button
            disabled={act.isPending}
            onClick={() => setAsking(true)}
            variant="destructive"
          >
            Smazat
          </Button>
          {!publishable && (
            <p className="text-muted-foreground text-sm">
              Ke zveřejnění chybí čeština nebo angličtina.
            </p>
          )}
        </div>
      )}
      <ConfirmDialog
        cancelLabel="Zrušit"
        confirmLabel="Smazat"
        description="Dotaz zmizí natrvalo ve všech jazycích."
        onConfirm={() => act.mutate(() => setFaq(entry, "deleted"))}
        onOpenChange={setAsking}
        open={asking}
        title="Smazat dotaz?"
        variant="destructive"
      />
    </Card>
  );
}

const FaqAdminPage: React.FC = () => {
  const [adding, setAdding] = useState(false);
  const query = useQuery({ queryKey: ["admin-faq"], queryFn: getAllFaq });
  const entries = query.data ?? [];
  return (
    <AdminPage
      action={
        !adding && <Button onClick={() => setAdding(true)}>Přidat dotaz</Button>
      }
      intro="Na webu jsou až za stálými dotazy."
      title="Časté dotazy"
    >
      {adding && (
        <div className="mb-4">
          <FaqForm
            onCancel={() => setAdding(false)}
            onDone={() => setAdding(false)}
          />
        </div>
      )}
      <ListState
        empty={entries.length === 0}
        query={query}
        text="Zatím žádné přidané dotazy"
      />
      <div className="space-y-4">
        {entries.map((entry, index) => (
          <Item
            entry={entry}
            first={index === 0}
            key={entry.id}
            last={index === entries.length - 1}
          />
        ))}
      </div>
    </AdminPage>
  );
};

export default FaqAdminPage;
