/**
 * What the legal pages say, in their order. The pages show it, and the build
 * writes it in English into their HTML, for readers without JavaScript such as
 * search engines and assistants (scripts/build/legal-html.ts).
 */
import { BROWSER_STORAGE } from "./browser-storage";
import { CONTACT_CONFIG, fullAddress } from "./contact-config";

/** A date changes together with the text, see docs/legal-rules.md. */
export const LEGAL_UPDATED = {
  terms: "2026-12-30",
  privacy: "2027-01-02",
  cookies: "2027-01-02",
} as const;

export type LegalPart = {
  title: string;
  /** Belongs under the part before it. */
  sub?: boolean;
  text?: string[];
  items?: (string | { name: string; text: string })[];
};

export type Translate = (
  key: string,
  values?: Record<string, string>
) => string;

const { company, email, phone } = CONTACT_CONFIG;

const all = (t: Translate, group: string, names: readonly string[]) =>
  names.map((name) => t(`${group}.${name}`));

/** A title with one text under it, as `title` and `description` in the files. */
const named = (t: Translate, group: string, names: readonly string[]) =>
  names.map((name) => ({
    name: t(`${group}.${name}.title`),
    text: t(`${group}.${name}.description`),
  }));

export function termsParts(t: Translate, language: string): LegalPart[] {
  const section = (name: string, items: readonly string[]): LegalPart => ({
    title: t(`terms.sections.${name}.title`),
    items: all(t, `terms.sections.${name}`, items),
  });
  const operator = "terms.sections.operator";
  const termination = "terms.sections.termination";
  const consumers = "terms.sections.consumers";
  return [
    {
      title: t("terms.introduction.title"),
      text: all(t, "terms.introduction", ["description", "important"]),
    },
    {
      title: t(`${operator}.title`),
      items: [
        t(`${operator}.who`, {
          name: company.legalName,
          id: company.registrationNumber,
          address: fullAddress(language),
        }),
        t(`${operator}.contact`, { email: email.legal }),
        ...all(t, operator, ["role", "sellers", "order"]),
      ],
    },
    section("acceptance", ["usage", "age", "legal", "changes"]),
    section("userObligations", [
      "truthful",
      "respectful",
      "legal",
      "security",
      "content",
    ]),
    section("prohibited", ["spam", "fraud", "illegal", "hacking", "violence"]),
    section("allowed", [
      "jobs",
      "vehicleSales",
      "gearLending",
      "community",
      "communication",
      "feedback",
    ]),
    section("disclaimer", ["service", "accuracy", "thirdParty", "limits"]),
    {
      title: t(`${termination}.title`),
      items: [
        ...all(t, termination, ["yourself", "violation"]),
        t(`${termination}.requestByEmail`, { email: email.privacy }),
        t(`${termination}.data`),
      ],
    },
    section("ugc", ["ownership", "rights", "removal"]),
    section("moderation", [
      "approval",
      "report",
      "decision",
      "reason",
      "appeal",
      "danger",
    ]),
    section("payments", ["platform", "refunds", "thirdparty", "invites"]),
    {
      title: t(`${consumers}.title`),
      items: [
        ...all(t, consumers, ["price", "withdrawal"]),
        t(`${consumers}.complaints`, { email: email.support }),
        t(`${consumers}.adr`),
      ],
    },
    section("advertising", [
      "offer",
      "label",
      "content",
      "refused",
      "removal",
      "privacy",
    ]),
    section("governingLaw", ["law", "courts"]),
    section("misc", ["severability", "assignment", "changes"]),
    {
      title: t("terms.intellectualProperty.title"),
      text: [t("terms.intellectualProperty.description")],
    },
    {
      sub: true,
      title: t("terms.intellectualProperty.youKeep.title"),
      items: all(t, "terms.intellectualProperty.youKeep", [
        "content",
        "photos",
        "profile",
      ]),
    },
    {
      sub: true,
      title: t("terms.intellectualProperty.weKeep.title"),
      items: all(t, "terms.intellectualProperty.weKeep", [
        "platform",
        "branding",
        "analytics",
      ]),
    },
    {
      title: t("terms.liability.title"),
      text: [t("terms.liability.description")],
      items: all(t, "terms.liability.items", [
        "technical",
        "userContent",
        "thirdParty",
        "dataLoss",
        "indirect",
      ]),
    },
    {
      title: t("terms.updates.title"),
      text: [t("terms.updates.description")],
    },
    {
      title: t("terms.contact.title"),
      text: [t("terms.contact.description")],
      items: [
        { name: t("terms.contact.email.title"), text: email.legal },
        { name: t("terms.contact.phone.title"), text: phone.main },
      ],
    },
  ];
}

const COLLECTED = {
  personal: ["name", "email", "phone", "location", "passkey"],
  profile: [
    "bio",
    "skills",
    "preferences",
    "details",
    "photo",
    "links",
    "visible",
  ],
  usage: ["pages", "actions", "preferences", "device"],
  communication: ["messages", "feedback", "reviews"],
  road: [
    "stays",
    "rides",
    "places",
    "spots",
    "loans",
    "reviews",
    "alerts",
    "trust",
    "reports",
    "moderation",
    "employerChecks",
    "trips",
    "questions",
    "stories",
    "experience",
  ],
};

/** `captcha`: Cloudflare is named only while it is in use. */
export function privacyParts(
  t: Translate,
  language: string,
  captcha: boolean
): LegalPart[] {
  const list = (name: string, items: readonly string[]): LegalPart => ({
    title: t(`privacy.${name}.title`),
    items: all(t, `privacy.${name}`, items),
  });
  const recipients = [
    "serviceProviders",
    "email",
    "errors",
    "maps",
    "members",
    "payments",
    "google",
    "push",
    "backups",
    "github",
    "analytics",
    ...(captcha ? ["captcha"] : []),
    "legal",
  ];
  return [
    {
      title: t("privacy.introduction.title"),
      text: [t("privacy.introduction.description")],
    },
    {
      title: t("privacy.controller.title"),
      text: [
        t("privacy.controller.text", {
          name: company.legalName,
          id: company.registrationNumber,
          address: fullAddress(language),
          email: email.privacy,
        }),
      ],
    },
    {
      title: t("privacy.principles.title"),
      items: named(t, "privacy.principles", [
        "transparency",
        "userControl",
        "minimalData",
        "security",
        "dataRetention",
        "globalCompliance",
      ]),
    },
    { title: t("privacy.data.title") },
    ...Object.entries(COLLECTED).map(([name, examples]) => ({
      sub: true,
      title: t(`privacy.data.${name}.title`),
      text: [
        t(`privacy.data.${name}.description`),
        `${t("privacy.data.purpose")}: ${t(`privacy.data.${name}.purpose`)}`,
      ],
      items: all(t, `privacy.data.${name}.examples`, examples),
    })),
    list("basis", ["contract", "consent", "interest", "law", "required"]),
    list("keeping", [
      "account",
      "applications",
      "payments",
      "alerts",
      "contact",
      "statistics",
    ]),
    { title: t("privacy.sharing.title") },
    ...recipients.map((name) => ({
      sub: true,
      title: t(`privacy.sharing.${name}.title`),
      items: ["purpose", "data", "safeguards"].map((column) => ({
        name: t(`privacy.sharing.table.${column}`),
        text: t(`privacy.sharing.${name}.${column}`),
      })),
    })),
    {
      title: t("privacy.transfers.title"),
      text: [t("privacy.transfers.text")],
    },
    {
      title: t("privacy.rights.title"),
      items: named(t, "privacy.rights", [
        "access",
        "correction",
        "deletion",
        "portability",
        "restriction",
        "objection",
        "withdraw",
        "complaint",
      ]),
    },
    {
      title: t("privacy.more.title"),
      items: [
        t("privacy.rights.how", { email: email.privacy }),
        ...all(t, "privacy.more", ["automated", "others", "changes"]),
      ],
    },
    {
      title: t("privacy.contact.title"),
      text: [t("privacy.contact.description")],
      items: [
        { name: t("privacy.contact.email"), text: email.privacy },
        { name: t("privacy.contact.phone"), text: phone.main },
        { name: t("privacy.contact.address"), text: fullAddress(language) },
      ],
    },
  ];
}

const COOKIES = {
  essential: ["session", "security", "preferences"],
  analytics: ["visits", "pages", "behavior"],
};

/** The page adds the buttons, and shows the last part as a table. */
export function cookiesParts(t: Translate): LegalPart[] {
  return [
    {
      title: t("cookies.introduction.title"),
      text: all(t, "cookies.introduction", ["description", "importance"]),
    },
    ...Object.entries(COOKIES).map(([name, examples]) => ({
      title: t(`cookies.types.${name}.title`),
      text: [
        t(`cookies.types.${name}.description`),
        `${t("cookies.types.duration")}: ${
          name === "analytics"
            ? t("cookies.types.analytics.duration")
            : t("cookies.details.duration.untilCleared")
        }`,
      ],
      items: all(t, `cookies.types.${name}.examples`, examples),
    })),
    {
      title: t("cookies.thirdParty.title"),
      text: all(t, "cookies.thirdParty", ["description", "warning"]),
    },
    {
      title: t("cookies.management.title"),
      text: [t("cookies.management.description")],
      items: named(t, "cookies.management", ["browser", "platform"]),
    },
    {
      title: t("cookies.details.title"),
      text: [t("cookies.details.note")],
      items: BROWSER_STORAGE.map(({ names, purpose, provider, duration }) => ({
        name: names.join(", "),
        text: [
          t(`cookies.details.purpose.${purpose}`),
          provider,
          t(`cookies.details.duration.${duration}`),
        ].join(", "),
      })),
    },
  ];
}
