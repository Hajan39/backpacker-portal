import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { RequiredMark } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { problemOf, REASONS } from "./admin-texts";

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
  const id = useId();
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
      <label className="block text-sm" htmlFor={`${id}-pick`}>
        <span className="font-medium">Častý důvod</span>
        <NativeSelect
          id={`${id}-pick`}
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
      </label>
      <label className="block text-sm" htmlFor={`${id}-text`}>
        <span className="font-medium">Důvod (dotyčný člen ho uvidí)</span>
        <RequiredMark />
        <Textarea
          className="mt-1"
          id={`${id}-text`}
          maxLength={500}
          onChange={(event) => setReason(event.target.value)}
          required
          value={reason}
        />
      </label>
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
