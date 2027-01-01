import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  canPublish,
  FAQ_LIMITS,
  type FaqEntry,
  type FaqText,
  type FaqTexts,
  filledTexts,
  saveFaq,
} from "@/services/faq/faq-service";
import { languageName, languageOptions } from "@/utils/story-versions";
import { problemOf } from "./admin-texts";
import { Field } from "./field";

const EMPTY: FaqText = { question: "", answer: "" };

type FaqFormProps = {
  entry?: FaqEntry;
  /** Words to start a new one from. */
  question?: string;
  children?: ReactNode;
  onDone: () => void;
  onCancel: () => void;
};

/** A question and its answer in every language somebody wrote them in. */
export function FaqForm({
  entry,
  question = "",
  children,
  onDone,
  onCancel,
}: FaqFormProps) {
  const queryClient = useQueryClient();
  const [texts, setTexts] = useState<FaqTexts>({
    cs: { ...EMPTY, question },
    en: EMPTY,
    ...entry?.texts,
  });
  const [problem, setProblem] = useState("");
  const save = useMutation({
    mutationFn: (filled: FaqTexts) => saveFaq(filled, entry),
    onSuccess: () => {
      for (const key of ["admin-faq", "faq"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      onDone();
    },
  });
  const write = (code: string, change: Partial<FaqText>) =>
    setTexts((all) => ({ ...all, [code]: { ...all[code], ...change } }));
  const submit = () => {
    const filled = filledTexts(texts);
    if (!filled) {
      setProblem("Doplňte otázku i odpověď aspoň v jednom jazyce.");
    } else if (entry?.published && !canPublish(filled)) {
      setProblem("Zveřejněný dotaz musí mít češtinu nebo angličtinu.");
    } else {
      setProblem("");
      save.mutate(filled);
    }
  };
  const message = problem || (save.isError ? problemOf(save.error) : "");
  return (
    <form
      className="space-y-4 rounded-lg bg-muted p-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {children}
      {Object.entries(texts).map(([code, text]) => (
        <fieldset className="space-y-3" key={code}>
          <legend className="mb-2 font-semibold first-letter:uppercase">
            {languageName(code, "cs")}
          </legend>
          <Field help="Tak, jak by se zeptal návštěvník." label="Otázka">
            {(id) => (
              // The whole of it has to be seen: a name may be at the end.
              <Textarea
                className="field-sizing-content"
                id={id}
                lang={code}
                maxLength={FAQ_LIMITS.question}
                onChange={(event) =>
                  write(code, { question: event.target.value })
                }
                value={text.question}
              />
            )}
          </Field>
          <Field help="Jedna až tři krátké věty." label="Odpověď">
            {(id) => (
              <Textarea
                id={id}
                lang={code}
                maxLength={FAQ_LIMITS.answer}
                onChange={(event) =>
                  write(code, { answer: event.target.value })
                }
                value={text.answer}
              />
            )}
          </Field>
        </fieldset>
      ))}
      <NativeSelect
        aria-label="Přidat jazyk"
        className="sm:w-56"
        onChange={(event) => write(event.target.value, { ...EMPTY })}
        value=""
      >
        <option value="">Přidat jazyk</option>
        {languageOptions("cs")
          .filter(({ code }) => !texts[code])
          .map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
      </NativeSelect>
      {message && (
        <p className="text-danger text-sm" role="alert">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button loading={save.isPending} type="submit">
          {entry ? "Uložit změny" : "Uložit bez zveřejnění"}
        </Button>
        <Button onClick={onCancel} type="button" variant="outline">
          Zrušit
        </Button>
      </div>
    </form>
  );
}
