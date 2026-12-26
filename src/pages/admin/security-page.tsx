import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import {
  CodeForm,
  secondStepProblem,
  useSecondStep,
} from "@/components/admin/second-step";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  type Pairing,
  startPairing,
  unpair,
} from "@/services/admin/second-step-service";

function Steps({ pairing, onDone }: { pairing: Pairing; onDone: () => void }) {
  return (
    <ol className="list-decimal space-y-6 pl-5">
      <li className="space-y-3">
        <p>
          Naskenujte obrázek aplikací Google Authenticator, Microsoft
          Authenticator nebo Hesla v iPhonu.
        </p>
        <img
          alt="QR kód pro ověřovací aplikaci"
          className="rounded-lg border bg-white p-2"
          height={200}
          src={pairing.picture}
          width={200}
        />
        <p>
          <a
            className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
            href={pairing.uri}
          >
            Jsem na telefonu, otevřít aplikaci
          </a>
        </p>
      </li>
      <li className="space-y-2">
        <p>
          Uložte si tento klíč do správce hesel. Obnovíte s ním kódy, když o
          telefon přijdete, a znovu už se neukáže.
        </p>
        <code className="wrap-anywhere block select-all rounded-lg bg-muted p-3">
          {pairing.key}
        </code>
      </li>
      <li>
        <CodeForm
          action="Zapnout druhé ověření"
          factor={pairing.factor}
          onDone={onDone}
        />
      </li>
    </ol>
  );
}

const SecurityPage: React.FC = () => {
  const queryClient = useQueryClient();
  const query = useSecondStep();
  const [removing, setRemoving] = useState(false);
  const pair = useMutation({ mutationFn: startPairing });
  const remove = useMutation({
    mutationFn: unpair,
    onSuccess: () => {
      setRemoving(false);
      return queryClient.invalidateQueries({ queryKey: ["second-step"] });
    },
  });
  const factor = query.data?.factor;
  const problem = pair.error ?? remove.error;
  return (
    <AdminPage
      intro="S druhým ověřením nestačí k správě heslo. Databáze chce i kód z vašeho telefonu a bez něj každý zásah odmítne."
      title="Zabezpečení"
    >
      <ListState empty={false} query={query} />
      {query.data && (
        <Card className="max-w-2xl gap-4 p-5">
          <h2 className="font-semibold text-xl">
            {factor ? "Druhé ověření je zapnuté" : "Druhé ověření je vypnuté"}
          </h2>
          {factor && !removing && (
            <>
              <p>
                Kód zadáte po každém přihlášení, když otevřete správu. Na web
                samotný se dál přihlásíte jako dřív.
              </p>
              <Button
                className="self-start"
                onClick={() => setRemoving(true)}
                type="button"
                variant="outline"
              >
                Vypnout nebo změnit telefon
              </Button>
            </>
          )}
          {factor && removing && (
            <>
              <p>
                Správu pak bude chránit jen heslo, dokud nespárujete nový
                telefon.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  loading={remove.isPending}
                  onClick={() => remove.mutate(factor)}
                  type="button"
                  variant="destructive"
                >
                  Vypnout
                </Button>
                <Button
                  onClick={() => setRemoving(false)}
                  type="button"
                  variant="outline"
                >
                  Zrušit
                </Button>
              </div>
            </>
          )}
          {!(factor || pair.data) && (
            <Button
              className="self-start"
              loading={pair.isPending}
              onClick={() => pair.mutate()}
              type="button"
            >
              Spárovat telefon
            </Button>
          )}
          {!factor && pair.data && (
            <Steps onDone={() => pair.reset()} pairing={pair.data} />
          )}
          {Boolean(problem) && (
            <p className="text-danger text-sm" role="alert">
              {secondStepProblem(problem)}
            </p>
          )}
        </Card>
      )}
    </AdminPage>
  );
};

export default SecurityPage;
