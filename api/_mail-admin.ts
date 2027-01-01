import type {
  MailDraft,
  MailGroup,
  MailList,
} from "../src/services/admin/mail-types.js";
import type { JobRow } from "./_jobs.js";
import { type Mail, mailService, sendMail } from "./_mail.js";
import {
  newsletterMail,
  orderLetter,
  type SignInKind,
  signInLetter,
} from "./_mail-letters.js";
import type { MatchPreview } from "./_match-preview.js";
import { database, memberOf } from "./_member.js";
import {
  notificationKinds,
  notificationTexts,
  type Texts,
} from "./_notification-texts.js";
import { signInMailReady } from "./_sign-in-mail.js";
import { notificationMail } from "./notify.js";
import { digest } from "./send-job-alerts.js";

/**
 * E-mails for /admin/emails, made by the same code as the real ones, with
 * examples in place of members and links that only open the site.
 *
 *   POST { do: "list", language }                  every e-mail and its usual words
 *   POST { do: "preview", mail, language, texts }  what it looks like
 *   POST { do: "send", …, to }                     one trial e-mail
 *
 * Changed words are saved by the database (admin_save_mail_texts), which also
 * counts the trial e-mails, so that a stolen account cannot send thousands.
 */

const SITE = "https://www.backpackerportal.com";
const MAX_TEXT = 600;
const EMAIL_RE = /^[^\s@,;<>"]{1,64}@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/;
const NOBODY = "00000000-0000-4000-8000-000000000000";

const EXAMPLE_ADVERT: MatchPreview = {
  watch: "Campervan",
  photo: `${SITE}/icons/icon-512.png`,
  condition: "good",
  place: "Perth, Australia",
  text: "Two beds, a gas cooker and a fridge. New tyres in May, serviced every 10,000 km. We fly home in March and can hand it over anywhere around Perth.",
};
/** What the e-mails about saved searches show of a match. */
const EXAMPLE_PREVIEWS: Record<string, MatchPreview> = {
  listing_match: EXAMPLE_ADVERT,
  rental_match: EXAMPLE_ADVERT,
  ride_match: {
    watch: "Perth",
    date: "2027-03-14",
    time: "08:30",
    text: "Two seats, one stop on the way.",
  },
  stay_match: {
    watch: "Nelson",
    place: "Nelson",
    text: "A room in the house, ten minutes from the beach.",
  },
  job_match: {
    jobs: [
      {
        id: NOBODY,
        title: "Apple picker",
        company: "Orchard Farm",
        location: "Hastings",
      },
      {
        id: NOBODY,
        title: "Vineyard worker",
        company: "Hill Estate",
        location: "Blenheim",
      },
    ],
  },
};
const SIGN_IN: SignInKind[] = [
  "confirmation",
  "recovery",
  "email_change",
  "magic_link",
];
const EXAMPLE_CODE = "123456";
const MAILS: { id: string; group: MailGroup; names: string[] }[] = [
  ...SIGN_IN.map((kind) => ({
    id: kind,
    group: "sign_in" as const,
    names: [
      `auth_${kind}_title`,
      `auth_${kind}_text`,
      "auth_ignore",
      ...(kind === "magic_link" ? [] : [`auth_${kind}_action`]),
    ],
  })),
  {
    id: "newsletter",
    group: "jobs",
    names: ["confirm_title", "confirm_text", "confirm_action"],
  },
  {
    id: "digest",
    group: "jobs",
    names: [
      "digest_title",
      "digest_intro",
      "digest_search",
      "digest_all",
      "digest_reason",
      "stop",
    ],
  },
  {
    id: "order",
    group: "notice",
    names: ["order_title", "order_text", "order_asked", "order_withdraw"],
  },
  ...notificationKinds.map((kind) => ({
    id: kind,
    group: "notice" as const,
    names: [
      kind,
      ...(Object.hasOwn(EXAMPLE_PREVIEWS, kind) && kind !== "job_match"
        ? ["digest_search"]
        : []),
      "open",
      "reason",
      "stop",
    ],
  })),
];

const EXAMPLE_JOB: JobRow = {
  id: NOBODY,
  title: "Apple picker",
  company: "Orchard Farm",
  location: "Hastings",
  country: "NZ",
  category: "agriculture",
  duration: null,
  description: "",
  perks: [],
  salary_amount: 25,
  salary_currency: "NZD",
  salary_frequency: "HOURLY",
  apply_url: null,
  source: null,
  created_at: null,
  valid_until: null,
};

function compose(id: string, to: string, language: string, texts: Texts): Mail {
  const kind = SIGN_IN.find((known) => known === id);
  if (kind) {
    return signInLetter(
      kind,
      to,
      language,
      texts,
      kind === "magic_link" ? { code: EXAMPLE_CODE } : { url: SITE },
      { from: "old@example.com", to: "new@example.com" }
    );
  }
  if (id === "newsletter") {
    return newsletterMail(to, language, texts, SITE);
  }
  if (id === "order") {
    return orderLetter(to, language, texts, {
      id: NOBODY,
      title: "Toyota HiAce 2004",
      days: 7,
      amount: 9900,
      currency: "CZK",
      created_at: "2027-01-01T12:00:00Z",
    });
  }
  if (id === "digest") {
    const reader = {
      id: NOBODY,
      email: to,
      unsubscribe_token: NOBODY,
      filters: null,
      language,
      member: null,
    };
    const mail = digest(reader, [EXAMPLE_JOB], () => texts);
    if (mail) {
      return mail;
    }
  }
  return notificationMail(
    {
      id: NOBODY,
      kind: id,
      params: {
        title: "Toyota HiAce 2004",
        price: 4500,
        currency: "AUD",
        total: 3,
        reason: "Spam",
        days: 7,
      },
      link: "/",
      email: to,
      language,
      unsubscribe_token: NOBODY,
      endpoints: [],
      preview: EXAMPLE_PREVIEWS[id],
    },
    texts
  );
}

const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const list = (language: string): MailList => ({
  signInHere: signInMailReady(),
  mails: MAILS.map(({ id, group, names }) => ({
    id,
    group,
    name: notificationTexts.cs[names[0]],
    texts: Object.fromEntries(
      names.map((name) => [name, notificationTexts[language][name]])
    ),
  })),
});

/** The words of the draft over the usual ones; null for anything unexpected. */
function draftTexts({ mail, language, texts }: MailDraft): Texts | null {
  const names = MAILS.find(({ id }) => id === mail)?.names;
  if (!(names && texts) || typeof texts !== "object") {
    return null;
  }
  const fine = Object.entries(texts).every(
    ([name, text]) =>
      names.includes(name) &&
      typeof text === "string" &&
      text.trim() !== "" &&
      text.length <= MAX_TEXT
  );
  return fine ? { ...notificationTexts[language], ...texts } : null;
}

/** Null when it may go out. The database asks who it is once more. */
async function claimTrial(
  req: Request,
  { mail, language }: MailDraft
): Promise<Response | null> {
  const claim = await database("/rest/v1/rpc/admin_claim_test_mail", {
    method: "POST",
    headers: { Authorization: req.headers.get("authorization") ?? "" },
    body: JSON.stringify({ p_mail: mail, p_language: language }),
  });
  if (claim.ok) {
    return null;
  }
  const { message } = (await claim.json().catch(() => ({}))) as {
    message?: string;
  };
  return message === "mail_limit"
    ? json({ error: "mail_limit" }, 429)
    : json({ error: "Not allowed" }, 403);
}

async function sendTrial(
  req: Request,
  draft: MailDraft & { to?: unknown },
  texts: Texts
): Promise<Response> {
  const { to } = draft;
  if (typeof to !== "string" || to.length > 254 || !EMAIL_RE.test(to)) {
    return json({ error: "mail_address" }, 400);
  }
  if (!mailService()) {
    return json({ error: "mail_off" }, 503);
  }
  const refused = await claimTrial(req, draft);
  if (refused) {
    return refused;
  }
  const { subject, html } = compose(draft.mail, to, draft.language, texts);
  // Nobody should take it for a real one. Its link to unsubscribe leads nowhere.
  const sent = await sendMail({ to, subject: `[TEST] ${subject}`, html });
  return sent ? json({ ok: true }) : json({ error: "mail_failed" }, 502);
}

async function answer(req: Request): Promise<Response> {
  const member = await memberOf(req);
  if (!member?.admin) {
    return json({ error: "Not allowed" }, member ? 403 : 401);
  }
  const body = (await req.json().catch(() => null)) as
    | (MailDraft & { do?: unknown; to?: unknown })
    | null;
  if (!(body && Object.hasOwn(notificationTexts, body.language))) {
    return json({ error: "Unknown language" }, 400);
  }
  if (body.do === "list") {
    return json(list(body.language));
  }
  const texts = draftTexts(body);
  if (!texts) {
    return json({ error: "mail_texts" }, 400);
  }
  if (body.do === "preview") {
    const { subject, html } = compose(body.mail, "", body.language, texts);
    return json({ subject, html });
  }
  return body.do === "send"
    ? sendTrial(req, body, texts)
    : json({ error: "Unknown action" }, 400);
}

export async function mailAdmin(req: Request): Promise<Response> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "Not configured" }, 503);
  }
  try {
    return await answer(req);
  } catch (error) {
    console.error("E-mails of the administration failed:", error);
    return json({ error: "Something went wrong" }, 500);
  }
}
