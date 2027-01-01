import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CodeFieldProps = {
  onUse: (code: string | undefined) => void;
  problem?: string;
};

export function CodeField({ onUse, problem }: CodeFieldProps) {
  const { t } = useTranslation("boost");
  const [text, setText] = useState("");
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onUse(text.trim() || undefined);
  };
  return (
    <form className="space-y-2" onSubmit={submit}>
      <Label help="boost.code" htmlFor={id}>
        {t("code")}
      </Label>
      <div className="flex gap-2">
        <Input
          aria-describedby={problem && `${id}-problem`}
          aria-invalid={!!problem}
          autoCapitalize="characters"
          autoComplete="off"
          className="max-w-60"
          id={id}
          maxLength={40}
          onChange={(event) => setText(event.target.value)}
          value={text}
        />
        <Button type="submit" variant="outline">
          {t("useCode")}
        </Button>
      </div>
      {problem && (
        <p className="text-danger text-sm" id={`${id}-problem`} role="alert">
          {problem}
        </p>
      )}
    </form>
  );
}
