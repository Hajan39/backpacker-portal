import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { problemOf, REASONS } from "./admin-texts";
import { Field } from "./field";

type ReasonFormProps = {
  /** What happens, said before it does. */
  children?: ReactNode;
  action: string;
  pending: boolean;
  error: unknown;
  disabled?: boolean;
  reasons?: string[];
  onSubmit: (reason: string) => void;
  onCancel: () => void;
};

/** Asks why. The author reads the answer, so it is never optional. */
export function ReasonForm({
  children,
  action,
  pending,
  error,
  disabled,
  reasons = REASONS,
  onSubmit,
  onCancel,
}: ReasonFormProps) {
  const [reason, setReason] = useState("");
  const enough = reason.trim().length >= 3;
  return (
    <form
      className="space-y-3 rounded-lg bg-muted p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (enough) {
          onSubmit(reason.trim());
        }
      }}
    >
      <Field
        help="Doplní text do pole níž. Můžete ho upravit."
        label="Častý důvod"
      >
        {(id) => (
          <NativeSelect
            id={id}
            onChange={(event) =>
              event.target.value && setReason(event.target.value)
            }
            value={reasons.includes(reason) ? reason : ""}
          >
            <option value="">Jiný, napíšu ho</option>
            {reasons.map((text) => (
              <option key={text}>{text}</option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field
        help="Jedna nebo dvě věty, čemu má člen rozumět."
        label="Důvod (dotyčný člen ho uvidí)"
        required
      >
        {(id) => (
          <Textarea
            id={id}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            required
            value={reason}
          />
        )}
      </Field>
      {children}
      {Boolean(error) && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!enough || disabled}
          loading={pending}
          type="submit"
          variant="destructive"
        >
          {action}
        </Button>
        <Button onClick={onCancel} type="button" variant="outline">
          Zrušit
        </Button>
      </div>
    </form>
  );
}
