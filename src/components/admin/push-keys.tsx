import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCopy } from "@/hooks/use-copy";
import { createPushKeys, type PushKeys as Keys } from "@/utils/push-keys";
import { Field } from "./field";

function Key({ name, value }: { name: string; value: string }) {
  const { copied, copy } = useCopy();
  return (
    <Field label={name}>
      {(id) => (
        <div className="flex gap-2">
          <Input
            autoComplete="off"
            className="min-w-0 flex-1"
            id={id}
            readOnly
            value={value}
          />
          <Button
            aria-label={`${copied ? "Zkopírováno" : "Kopírovat"} ${name}`}
            onClick={() => copy(value)}
            type="button"
            variant="outline"
          >
            <span aria-live="polite">
              {copied ? "Zkopírováno" : "Kopírovat"}
            </span>
          </Button>
        </div>
      )}
    </Field>
  );
}

/** Makes the pair for push notifications. It exists only on this page. */
export function PushKeys() {
  const [keys, setKeys] = useState<Keys | null>(null);
  const [failed, setFailed] = useState(false);
  const create = () =>
    createPushKeys().then(setKeys, () => {
      setFailed(true);
    });

  if (keys) {
    return (
      <div className="space-y-3">
        <Key name="VITE_VAPID_PUBLIC_KEY" value={keys.publicKey} />
        <Key name="VAPID_PRIVATE_KEY" value={keys.privateKey} />
        <p className="text-muted-foreground text-sm">
          Klíče vznikly ve vašem prohlížeči a web je nikam neukládá. Po opuštění
          stránky zmizí. Vždy použijte oba z jedné dvojice.
        </p>
      </div>
    );
  }
  return (
    <div>
      <Button onClick={create} type="button" variant="outline">
        Vytvořit klíče
      </Button>
      {failed && (
        <p className="mt-2 text-danger" role="alert">
          Klíče se nepodařilo vytvořit. Zkuste jiný prohlížeč.
        </p>
      )}
    </div>
  );
}
