/**
 * Writes the sign-in e-mails to supabase/templates. Supabase sends them, so
 * the files have to be pasted there: Authentication, Emails, Templates.
 */
import { writeFileSync } from "node:fs";
import { mailDocument, mailParagraph } from "../../api/_mail-design.ts";

const IGNORE = {
  en: "If you did not ask for this, do nothing.",
  cs: "Pokud jste o to nežádali, nic nedělejte.",
};
const MAILS = {
  confirmation: {
    title: "Confirm your e-mail",
    text: "Welcome to Backpacker Portal. Press the button and your account is ready.",
    action: "Confirm e-mail / Potvrdit e-mail",
    cs: "Vítejte na Backpacker Portalu. Klepněte na tlačítko a účet je hotový.",
  },
  recovery: {
    title: "Choose a new password",
    text: "Press the button and choose a new password for Backpacker Portal.",
    action: "New password / Nové heslo",
    cs: "Klepněte na tlačítko a zvolte si nové heslo pro Backpacker Portal.",
  },
  email_change: {
    title: "Confirm your new e-mail",
    text: "The e-mail of your account is to change from {{ .Email }} to {{ .NewEmail }}.",
    action: "Confirm change / Potvrdit změnu",
    cs: "E-mail vašeho účtu se má změnit z {{ .Email }} na {{ .NewEmail }}.",
  },
};

for (const [name, { title, text, action, cs }] of Object.entries(MAILS)) {
  const html = mailDocument({
    language: "en",
    title,
    body: `${mailParagraph(`${text} ${IGNORE.en}`)}<div lang="cs">${mailParagraph(`${cs} ${IGNORE.cs}`)}</div>`,
    action: { label: action, url: "{{ .ConfirmationURL }}" },
  });
  writeFileSync(`supabase/templates/${name}.html`, `${html}\n`);
}
