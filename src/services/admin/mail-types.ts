/** What /api/send-email?do=texts takes and answers. */
export type MailGroup = "sign_in" | "jobs" | "notice";

export type MailTemplate = {
  id: string;
  group: MailGroup;
  /** Its subject in Czech, the language of the administration. */
  name: string;
  /** The words of the e-mail as they are in the code, by name. */
  texts: Record<string, string>;
};

export type MailList = {
  mails: MailTemplate[];
  /** Whether the site may send the sign-in e-mails instead of Supabase. */
  signInHere: boolean;
};

export type MailDraft = {
  mail: string;
  language: string;
  texts: Record<string, string>;
};

export type MailPreview = { subject: string; html: string };
