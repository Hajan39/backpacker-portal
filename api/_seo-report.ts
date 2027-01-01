import { mailParagraph } from "./_mail-design.js";

/** What the week brought, from tell_admins_about_seo. Without a source its numbers miss. */
export type SeoReport = {
  urgent?: number;
  fresh?: number;
  clicks?: number;
  clicks_before?: number;
  sign_ups?: number;
  sign_ups_before?: number;
};

const compared = (name: string, now?: number, before?: number): string[] =>
  now === undefined
    ? []
    : [
        `${name} za 28 dní: ${Number(now)}${before === undefined ? "" : `, předtím ${Number(before)}`}`,
      ];

/** The body of the weekly e-mail. In Czech, like the whole administration. */
export const seoReportBody = (report: SeoReport): string =>
  [
    `Naléhavé: ${Number(report.urgent ?? 0)}`,
    `Nové za týden: ${Number(report.fresh ?? 0)}`,
    ...compared("Kliknutí z Googlu", report.clicks, report.clicks_before),
    ...compared(
      "Registrace z vyhledávačů",
      report.sign_ups,
      report.sign_ups_before
    ),
  ]
    .map(mailParagraph)
    .join("");
