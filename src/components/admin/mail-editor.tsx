import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  changesOf,
  placeholdersOf,
  previewMail,
  type SavedTexts,
  saveTexts,
  sendTrialMail,
  unknownPlaceholders,
} from "@/services/admin/mail-service";
import type { MailTemplate } from "@/services/admin/mail-types";
import { problemOf } from "./admin-texts";
import { Field } from "./field";

const MAX = 600;
const PREVIEW_DELAY_MS = 500;
/** By the end of the name; whatever is not here is the subject. */
const LABELS: [end: string, label: string][] = [
  ["digest_search", "Úvod u uloženého hledání"],
  ["digest_intro", "Úvod"],
  ["digest_all", "Tlačítko"],
  ["digest_reason", "Patička"],
  ["auth_ignore", "Věta za textem"],
  ["_action", "Tlačítko"],
  ["_text", "Text"],
  ["open", "Tlačítko"],
  ["reason", "Patička"],
  ["stop", "Odkaz na odhlášení"],
];
const SHARED = ["open", "reason", "stop", "auth_ignore"];
const labelOf = (name: string) =>
  LABELS.find(([end]) => name.endsWith(end))?.[1] ?? "Předmět a nadpis";

function helpOf(name: string, usual: string): string {
  const words = placeholdersOf(usual).map((word) => `{{${word}}}`);
  return [
    words.length > 0 ? `Web doplní: ${words.join(", ")}.` : "",
    SHARED.includes(name) ? "Změní se i v ostatních e-mailech." : "",
  ]
    .filter(Boolean)
    .join(" ");
}

type MailEditorProps = {
  mail: MailTemplate;
  language: string;
  saved: SavedTexts;
  /** What was typed and not saved yet. */
  draft: Record<string, string>;
  onDraft: (draft: Record<string, string>) => void;
  children?: ReactNode;
};

/** The words of one e-mail in one language, what it looks like and a trial. */
export function MailEditor({
  mail,
  language,
  saved,
  draft,
  onDraft,
  children,
}: MailEditorProps) {
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const [to, setTo] = useState(currentUser?.email ?? "");
  const texts = Object.fromEntries(
    Object.entries(mail.texts).map(([name, usual]) => [
      name,
      draft[name] ?? saved[name] ?? usual,
    ])
  );
  const changes = changesOf(mail.texts, saved, texts);
  const changed = Object.keys(changes).length > 0;
  const unknown = unknownPlaceholders(mail.texts, texts);
  const empty = Object.values(texts).some((text) => !text.trim());
  let problem = "";
  if (empty) {
    problem = "Žádné pole nesmí být prázdné.";
  } else if (unknown.length > 0) {
    problem = `Tohle web doplnit neumí: ${unknown.map((word) => `{{${word}}}`).join(", ")}.`;
  }

  const shown = useDebouncedValue(JSON.stringify(texts), PREVIEW_DELAY_MS);
  const preview = useQuery({
    queryKey: ["admin-mail-preview", mail.id, language, shown],
    queryFn: () =>
      previewMail({ mail: mail.id, language, texts: JSON.parse(shown) }),
    enabled: !problem,
    placeholderData: (previous) => previous,
  });
  const save = useMutation({
    mutationFn: () => saveTexts(language, changes, saved),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-mail-saved"] });
      onDraft({});
    },
  });
  const trial = useMutation({
    mutationFn: () => sendTrialMail({ mail: mail.id, language, texts }, to),
  });
  const write = (change: Record<string, string>) => {
    save.reset();
    trial.reset();
    onDraft({ ...draft, ...change });
  };
  const message = problem || (save.isError ? problemOf(save.error) : "");

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="min-w-0 space-y-6">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
        >
          {children}
          {Object.entries(mail.texts).map(([name, usual]) => {
            const help = helpOf(name, usual);
            return (
              <Field key={name} label={labelOf(name)}>
                {(id) => (
                  <>
                    <Textarea
                      aria-describedby={help ? `${id}-help` : undefined}
                      className="field-sizing-content min-h-11"
                      id={id}
                      lang={language}
                      maxLength={MAX}
                      onChange={(event) =>
                        // An e-mail keeps no line breaks.
                        write({
                          [name]: event.target.value.replace(/\n/g, " "),
                        })
                      }
                      rows={1}
                      value={texts[name]}
                    />
                    {help && (
                      <p
                        className="text-muted-foreground text-sm"
                        id={`${id}-help`}
                      >
                        {help}
                      </p>
                    )}
                  </>
                )}
              </Field>
            );
          })}
          {message && (
            <p className="text-danger text-sm" role="alert">
              {message}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={!changed || Boolean(problem)}
              loading={save.isPending}
              type="submit"
            >
              Uložit
            </Button>
            <Button
              disabled={Object.entries(mail.texts).every(
                ([name, usual]) => texts[name] === usual
              )}
              onClick={() => write(mail.texts)}
              type="button"
              variant="outline"
            >
              Vrátit původní text
            </Button>
            <output className="text-muted-foreground text-sm">
              {save.isSuccess && !changed && "Uloženo."}
              {changed && "Neuložené změny"}
            </output>
          </div>
        </form>

        <form
          className="space-y-2 border-border border-t pt-6"
          onSubmit={(event) => {
            event.preventDefault();
            trial.mutate();
          }}
        >
          <Field label="Poslat zkušební e-mail na adresu">
            {(id) => (
              <div className="flex flex-wrap gap-2">
                <Input
                  autoComplete="email"
                  className="min-w-0 grow basis-56"
                  id={id}
                  maxLength={254}
                  onChange={(event) => {
                    trial.reset();
                    setTo(event.target.value);
                  }}
                  required
                  type="email"
                  value={to}
                />
                <Button
                  disabled={Boolean(problem)}
                  loading={trial.isPending}
                  type="submit"
                  variant="outline"
                >
                  Poslat
                </Button>
              </div>
            )}
          </Field>
          <p className="text-muted-foreground text-sm">
            Pošle se text, který vidíte, i neuložený. Předmět začíná [TEST].
          </p>
          {trial.isError && (
            <p className="text-danger text-sm" role="alert">
              {problemOf(trial.error)}
            </p>
          )}
          <output className="block text-sm text-success">
            {trial.isSuccess && `Odesláno na ${to}.`}
          </output>
        </form>
      </div>

      <Card className="min-w-0 gap-3 self-start p-4 sm:p-4">
        <h2 className="font-semibold">Náhled s ukázkovými údaji</h2>
        {preview.isError && (
          <p className="text-danger text-sm" role="alert">
            Náhled se nepovedlo načíst.
          </p>
        )}
        {preview.data && (
          <>
            <p className="wrap-anywhere text-sm" lang={language}>
              <span className="text-muted-foreground" lang="cs">
                Předmět:{" "}
              </span>
              {preview.data.subject}
            </p>
            {/* Without rights: no scripts, and its links open nothing. */}
            <iframe
              className="h-125 w-full rounded-lg border border-border"
              sandbox=""
              srcDoc={preview.data.html.replace(
                "<head>",
                '<head><base target="_blank">'
              )}
              title="Náhled e-mailu"
            />
          </>
        )}
      </Card>
    </div>
  );
}
