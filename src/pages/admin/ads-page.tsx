/** Adverts of partners in the guides and in the list of jobs, see docs/ads.md. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdForm, CATEGORIES, KINDS, PLACES } from "@/components/admin/ad-form";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import { problemOf } from "@/components/admin/admin-texts";
import { AdCard } from "@/components/ads/ad-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { type Ad, getAllAds, setAd } from "@/services/ads/ads-service";
import { countryName } from "@/utils/job-format";
import { languageName } from "@/utils/story-versions";

const day = (date: string) =>
  new Date(date).toLocaleDateString("cs", { dateStyle: "medium" });

/** Published does not mean seen: it may be over or yet to come. */
function stateOf({ published, starts_on, ends_on }: Ad) {
  const today = new Date().toISOString().slice(0, 10);
  if (!published) {
    return "Nezveřejněná";
  }
  if (ends_on && ends_on < today) {
    return "Skončila";
  }
  return starts_on > today ? "Teprve začne" : "Na webu";
}

function Item({ ad }: { ad: Ad }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const act = useMutation({
    mutationFn: (action: Parameters<typeof setAd>[1]) => setAd(ad, action),
    onSuccess: () =>
      Promise.all(
        ["admin-ads", "ads"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      ),
  });
  const state = stateOf(ad);
  const [language, text] = Object.entries(ad.texts)[0];
  return (
    <Card className="gap-3 p-4 sm:p-4" data-testid="admin-ad">
      <div className="flex items-start gap-3">
        <h2 className="wrap-anywhere min-w-0 grow font-semibold">
          {ad.advertiser}
        </h2>
        <Badge
          className={
            state === "Na webu"
              ? "shrink-0 bg-success-soft text-success"
              : "shrink-0 bg-muted text-foreground"
          }
        >
          {state}
        </Badge>
      </div>
      <p className="text-muted-foreground text-sm">
        {[
          KINDS[ad.kind],
          PLACES[ad.place],
          ad.category
            ? (CATEGORIES[ad.place][ad.category] ?? ad.category)
            : "Všechny kategorie",
          ad.country ? countryName(ad.country, "cs") : "Všechny země",
          `od ${day(ad.starts_on)}${ad.ends_on ? ` do ${day(ad.ends_on)}` : ""}`,
          Object.keys(ad.texts)
            .map((code) => languageName(code, "cs"))
            .join(", "),
        ].join(" · ")}
      </p>
      {act.isError && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(act.error)}
        </p>
      )}
      {editing ? (
        <AdForm
          ad={ad}
          onCancel={() => setEditing(false)}
          onDone={() => setEditing(false)}
        />
      ) : (
        <>
          <AdCard ad={ad} language={language} text={text} />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={act.isPending}
              onClick={() => act.mutate(ad.published ? "hidden" : "published")}
              variant={ad.published ? "outline" : "default"}
            >
              {ad.published ? "Skrýt" : "Zveřejnit"}
            </Button>
            <Button
              disabled={act.isPending}
              onClick={() => setEditing(true)}
              variant="outline"
            >
              Upravit
            </Button>
            <Button
              disabled={act.isPending}
              onClick={() => setAsking(true)}
              variant="destructive"
            >
              Smazat
            </Button>
          </div>
        </>
      )}
      <ConfirmDialog
        cancelLabel="Zrušit"
        confirmLabel="Smazat"
        description="Reklama zmizí natrvalo ve všech jazycích."
        onConfirm={() => act.mutate("deleted")}
        onOpenChange={setAsking}
        open={asking}
        title="Smazat reklamu?"
        variant="destructive"
      />
    </Card>
  );
}

const AdsAdminPage: React.FC = () => {
  const [adding, setAdding] = useState(false);
  const query = useQuery({ queryKey: ["admin-ads"], queryFn: getAllAds });
  const ads = query.data ?? [];
  return (
    <AdminPage
      action={
        !adding && (
          <Button onClick={() => setAdding(true)}>Přidat reklamu</Button>
        )
      }
      intro="Na stránce je vždy nejvýš jedna a vždy označená. Když jich na stejné místo patří víc, střídají se po dnech."
      title="Reklama"
    >
      {adding && (
        <div className="mb-4">
          <AdForm
            onCancel={() => setAdding(false)}
            onDone={() => setAdding(false)}
          />
        </div>
      )}
      <ListState
        empty={ads.length === 0}
        query={query}
        text="Zatím žádná reklama"
      />
      <div className="space-y-4">
        {ads.map((ad) => (
          <Item ad={ad} key={ad.id} />
        ))}
      </div>
    </AdminPage>
  );
};

export default AdsAdminPage;
