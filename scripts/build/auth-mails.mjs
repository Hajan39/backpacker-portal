/**
 * Writes the sign-in e-mails and their subjects to supabase/templates, from
 * public/locales/<language>/auth-mail.json. Supabase has one template for all
 * members, so it holds every language and chooses by the one saved with the
 * account. Whoever has none reads English.
 *
 * Run `npm run i18n:auth-mails` after a change of those texts or of
 * api/_mail-design.ts; a unit test checks it. The workflow "Sync Supabase Auth
 * email templates" puts the files into Supabase.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  mailCode,
  mailDocument,
  mailParagraph,
} from "../../api/_mail-design.ts";

const LOCALES = "public/locales";
const FOLDER = "supabase/templates";

// The token works in any browser. {{ .ConfirmationURL }} works only in the one
// that asked, and people often open mail elsewhere.
// Without a link: a code is asked for where somebody is signing in.
const LINKS = {
  magic_link: null,
  confirmation: "/auth/callback?token_hash={{ .TokenHash }}&amp;type=email",
  recovery:
    "/auth/reset-password?token_hash={{ .TokenHash }}&amp;type=recovery",
  email_change:
    "/auth/callback?token_hash={{ .TokenHash }}&amp;type=email_change",
};
// Members can write anything into their own data: %v makes a text of it, so a
// strange value is only a language we do not have.
const LANGUAGE = '{{ $l := printf "%v" .Data.language }}';

function readTexts() {
  return Object.fromEntries(
    readdirSync(LOCALES)
      .sort()
      .map((language) => [
        language,
        JSON.parse(
          readFileSync(`${LOCALES}/${language}/auth-mail.json`, "utf8")
        ),
      ])
  );
}

/** The text of each language, in the words of Go templates. */
function choose(texts, pick) {
  const { en, ...others } = texts;
  const branches = Object.entries(others).map(
    ([language, own], index) =>
      `{{ ${index === 0 ? "if" : "else if"} eq $l "${language}" }}${pick(own, language)}`
  );
  return `${branches.join("")}{{ else }}${pick(en, "en")}{{ end }}`;
}

/** Files of supabase/templates by name. */
export function authMails(texts = readTexts()) {
  const files = {};
  const subjects = {};
  for (const [mail, link] of Object.entries(LINKS)) {
    const title = choose(texts, (own) => own[mail].title);
    const text = choose(texts, (own) =>
      `${own[mail].text} ${own.ignore}`
        .replace("{{from}}", "{{ .Email }}")
        .replace("{{to}}", "{{ .NewEmail }}")
    );
    const html = mailDocument({
      language: choose(texts, (_own, language) => language),
      title,
      body: mailParagraph(text) + (link ? "" : mailCode("{{ .Token }}")),
      ...(link && {
        action: {
          label: choose(texts, (own) => own[mail].action),
          url: `https://www.backpackerportal.com${link}`,
        },
      }),
    });
    files[`${mail}.html`] = `${LANGUAGE}${html}\n`;
    subjects[mail] = `${LANGUAGE}${title}`;
  }
  files["subjects.json"] = `${JSON.stringify(subjects, null, 2)}\n`;
  return files;
}

if (process.argv[1]?.endsWith("auth-mails.mjs")) {
  for (const [name, content] of Object.entries(authMails())) {
    writeFileSync(`${FOLDER}/${name}`, content);
  }
}
