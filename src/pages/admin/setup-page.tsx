/**
 * What the owner still has to set up. In Czech, unlike the rest of the admin:
 * it is a list for the operator, not a tool for moderators. The server looks
 * at its settings (api/_setup.ts) and never sends a value; the rest is read from
 * the public repository.
 */
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleHelp,
} from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getSetupState } from "@/services/admin/setup-service";
import { type SetupItem, setupItems } from "./setup-items";

const LOOK = {
  done: { icon: CircleCheck, color: "text-success", label: "Hotovo" },
  todo: { icon: CircleDashed, color: "text-warning", label: "Zbývá" },
  broken: { icon: CircleAlert, color: "text-danger", label: "Nefunguje" },
  unknown: {
    icon: CircleHelp,
    color: "text-muted-foreground",
    label: "Nezjištěno",
  },
};

function Item({ item }: { item: SetupItem }) {
  const { icon: Icon, color, label } = LOOK[item.state ?? "unknown"];
  return (
    <Card className="gap-2 p-4 sm:p-5" data-testid={`setup-${item.id}`}>
      <h3 className="flex items-start gap-3 font-semibold text-foreground text-lg">
        <Icon aria-hidden="true" className={`mt-1 size-5 shrink-0 ${color}`} />
        <span>
          {item.title}{" "}
          <span className={`font-medium text-sm ${color}`}>{label}</span>
        </span>
      </h3>
      <p className="text-foreground">{item.found}</p>
      {item.state !== "done" && (
        <>
          <p className="text-muted-foreground text-sm">{item.why}</p>
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer items-center gap-1 font-medium text-primary">
              Jak na to
              <ChevronDown
                aria-hidden="true"
                className="size-4 group-open:rotate-180"
              />
            </summary>
            <ol className="list-decimal space-y-2 pb-2 pl-5 text-foreground">
              {item.steps.map((step) => (
                <li className="wrap-anywhere" key={step}>
                  {step}
                </li>
              ))}
            </ol>
          </details>
          <p className="flex flex-wrap gap-x-5">
            {item.links.map(([text, href]) => (
              <a
                className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
                href={href}
                key={href}
                {...(href.startsWith("/")
                  ? {}
                  : { target: "_blank", rel: "noopener noreferrer" })}
              >
                {text}
              </a>
            ))}
          </p>
        </>
      )}
    </Card>
  );
}

const SetupPage: React.FC = () => {
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["setup-state"],
    queryFn: getSetupState,
    retry: false,
  });
  const items = data ? setupItems(data) : [];
  const open = items.filter(
    ({ state }) => state === "todo" || state === "broken"
  );
  const groups: [string, SetupItem[]][] = [
    ["Zbývá nastavit", open.filter(({ optional }) => !optional)],
    ["Až budete chtít", open.filter(({ optional }) => optional)],
    ["Nepodařilo se ověřit", items.filter(({ state }) => state === null)],
    ["Hotovo", items.filter(({ state }) => state === "done")],
  ];
  return (
    <PageLayout maxWidth="lg" title="Co zbývá nastavit">
      <SEOHead
        description="Přehled nastavení webu."
        noIndex={true}
        title="Co zbývá nastavit"
      />
      <AdminNav />
      <div lang="cs">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-foreground">
            {data && `Hotovo ${groups[3][1].length} z ${items.length}.`}
          </p>
          <Button
            loading={isFetching}
            onClick={() => refetch()}
            type="button"
            variant="outline"
          >
            Zkontrolovat znovu
          </Button>
        </div>
        <p className="mb-6 rounded-xl bg-info-soft p-4 text-foreground">
          Klíče a hesla zadávejte jen do uvedených služeb. Neposílejte je
          e-mailem ani v chatu. Tato stránka jejich hodnoty nezná.
        </p>
        {isFetching && !data && <LoadingSpinner />}
        {isError && (
          <p className="text-danger" role="alert">
            Stav se nepodařilo načíst.
          </p>
        )}
        {groups.map(
          ([title, group]) =>
            group.length > 0 && (
              <section className="mb-8 space-y-3" key={title}>
                <h2 className="font-semibold text-foreground text-xl">
                  {title} ({group.length})
                </h2>
                {group.map((item) => (
                  <Item item={item} key={item.id} />
                ))}
              </section>
            )
        )}
      </div>
    </PageLayout>
  );
};

export default SetupPage;
