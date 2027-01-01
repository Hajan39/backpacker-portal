/** The words of the e-mails the site sends. The usual ones are in the code. */
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import { Field } from "@/components/admin/field";
import { MailEditor } from "@/components/admin/mail-editor";
import { NativeSelect } from "@/components/ui/native-select";
import { getMails, getSavedTexts } from "@/services/admin/mail-service";
import type { MailGroup } from "@/services/admin/mail-types";
import { languageOptions } from "@/utils/story-versions";

const GROUPS: [MailGroup, string][] = [
  ["sign_in", "Účet a přihlášení"],
  ["jobs", "Odběr nabídek práce"],
  ["notice", "Upozornění členům"],
];

const EmailsPage: React.FC = () => {
  const [language, setLanguage] = useState("cs");
  const [id, setId] = useState("confirmation");
  // Kept when somebody looks at another e-mail in between.
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>(
    {}
  );
  const list = useQuery({
    queryKey: ["admin-mails", language],
    queryFn: () => getMails(language),
    placeholderData: (previous) => previous,
  });
  const saved = useQuery({
    queryKey: ["admin-mail-saved", language],
    queryFn: () => getSavedTexts(language),
  });
  const mails = list.data?.mails ?? [];
  const mail = mails.find((one) => one.id === id);
  const key = `${language}:${id}`;
  const ready = mail && saved.data && !list.isPlaceholderData;
  return (
    <AdminPage
      filters={
        <div className="flex flex-wrap gap-3">
          <Field
            className="min-w-0 grow basis-64"
            help="Který e-mail chcete upravit."
            label="E-mail"
          >
            {(field) => (
              <NativeSelect
                id={field}
                onChange={(event) => setId(event.target.value)}
                value={id}
              >
                {GROUPS.map(([group, title]) => (
                  <optgroup key={group} label={title}>
                    {mails
                      .filter((one) => one.group === group)
                      .map((one) => (
                        <option key={one.id} value={one.id}>
                          {one.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            className="w-full sm:w-48"
            help="Každý jazyk má vlastní text."
            label="Jazyk"
          >
            {(field) => (
              <NativeSelect
                id={field}
                onChange={(event) => setLanguage(event.target.value)}
                value={language}
              >
                {languageOptions("cs").map(({ code, name }) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>
      }
      intro="Změna platí jen pro vybraný jazyk. Upozornění v aplikaci zůstávají beze změny."
      title="E-maily"
    >
      {ready ? (
        <MailEditor
          draft={drafts[key] ?? {}}
          key={key}
          language={language}
          mail={mail}
          onDraft={(draft) => setDrafts((all) => ({ ...all, [key]: draft }))}
          saved={saved.data}
        >
          {mail.group === "sign_in" && !list.data?.signInHere && (
            <p className="rounded-lg bg-muted p-4 text-sm">
              Tenhle e-mail zatím posílá Supabase se svým textem. Zkoušku si
              poslat můžete, ale úprava začne platit až po zapnutí v{" "}
              <Link className="text-primary underline" to="/admin/setup">
                nastavení webu
              </Link>
              .
            </p>
          )}
        </MailEditor>
      ) : (
        <ListState
          empty={false}
          query={{
            isPending: !(list.isError || saved.isError),
            isError: list.isError || saved.isError,
            refetch: () => Promise.all([list.refetch(), saved.refetch()]),
          }}
        />
      )}
    </AdminPage>
  );
};

export default EmailsPage;
