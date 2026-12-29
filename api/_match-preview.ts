import { escapeHtml } from "./_jobs.js";
import { mailLink, mailParagraph } from "./_mail-design.js";
import { fill } from "./_mail-texts.js";
import type { Texts } from "./_notification-texts.js";

/** What a saved search found, as private.match_preview in the database has it. */
export type MatchPreview = {
  /** The name of the saved search. */
  watch?: string;
  photo?: string;
  condition?: string;
  place?: string;
  /** Of a ride: day and local time. */
  date?: string;
  time?: string;
  text?: string;
  jobs?: {
    id: string;
    title: string;
    company?: string | null;
    location?: string | null;
  }[];
};

const SITE = "https://www.backpackerportal.com";
const MAX_TEXT = 200;
const SPACES = /\s+/g;
const LAST_WORD = /\s+\S*$/;

/** The start of a longer text, ending with a whole word. */
export function excerpt(text: string): string {
  const line = text.replace(SPACES, " ").trim();
  return line.length <= MAX_TEXT
    ? line
    : `${line.slice(0, MAX_TEXT).replace(LAST_WORD, "")}…`;
}

/** Only pictures from our own storage: another address could count readers. */
function ownPhoto(photo?: string): string | null {
  const storage = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const ours = [
    `${SITE}/`,
    ...(storage ? [`${storage}/storage/v1/object/public/`] : []),
  ];
  return photo && ours.some((start) => photo.startsWith(start)) ? photo : null;
}

const small = (html: string): string =>
  `<p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#5a605c">${html}</p>`;

const day = (date: string, language: string): string =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString(language, {
    weekday: "short",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

/** The body of the e-mail, or nothing when there is nothing to show. */
export function matchBody(
  preview: MatchPreview,
  texts: Texts,
  language: string,
  link: string
): string {
  const parts: string[] = [];
  const photo = ownPhoto(preview.photo);
  if (photo) {
    parts.push(
      `<a href="${escapeHtml(SITE + link)}"><img src="${escapeHtml(photo)}" width="510" alt="" style="display:block;width:100%;max-width:510px;height:auto;border:0;border-radius:12px;margin:0 0 16px"></a>`
    );
  }
  const facts = [
    preview.date && day(preview.date, language),
    preview.time,
    preview.place,
    preview.condition && texts[`condition_${preview.condition}`],
  ].filter((fact): fact is string => Boolean(fact));
  if (facts.length > 0) {
    parts.push(small(escapeHtml(facts.join(" · "))));
  }
  if (preview.text?.trim()) {
    parts.push(mailParagraph(escapeHtml(excerpt(preview.text))));
  }
  for (const job of preview.jobs ?? []) {
    const where = [job.company, job.location].filter(Boolean).join(" · ");
    parts.push(
      `<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:#5a605c"><a href="${SITE}/marketplace/jobs/${encodeURIComponent(job.id)}" style="color:#115e59;font-weight:600;text-decoration:underline">${escapeHtml(job.title)}</a>${where ? `<br><span style="font-size:14px">${escapeHtml(where)}</span>` : ""}</p>`
    );
  }
  if (preview.watch) {
    const name = fill(texts.digest_search, { title: preview.watch });
    parts.push(small(mailLink(escapeHtml(name), `${SITE}/me/watches`)));
  }
  return parts.join("\n");
}
