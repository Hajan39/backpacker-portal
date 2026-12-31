/**
 * Pure helpers for dynamic per-page meta injection (see api/render.ts).
 *
 * Detail pages are client-rendered, so crawlers and social-share bots receive
 * generic site meta. These helpers fetch the entity and rewrite the HTML shell's
 * <head> with entity-specific title/description/Open Graph/Twitter tags plus
 * JobPosting JSON-LD, so a shared job/listing link shows a correct preview.
 */
import { NOTE_WORTH_FINDING } from "../src/types/outdoors.js";
import { countryName, isWorthASearchResult, perkLabel } from "./_jobs.js";

const SITE = "https://www.backpackerportal.com";
const DEFAULT_IMAGE = `${SITE}/images/og-card.png`;
const MAX_DESC = 160;

const TITLE_REGEX = /<title>[\s\S]*?<\/title>/i;
const HEAD_CLOSE_REGEX = /<\/head>/i;
const ROBOTS_REGEX = /<meta\s+name="robots"[^>]*>/i;

export type DetailType =
  | "job"
  | "listing"
  | "travel_log"
  | "travel_plan"
  | "employer"
  | "question"
  | "spot"
  | "member";

export type PageMeta = {
  title: string;
  description: string;
  image: string;
  canonical: string;
  ogType: string;
  jsonLd?: Record<string, unknown>;
  /** Readable page content placed inside #root until the app mounts. */
  bodyHtml?: string;
  /** Hidden from public lists: reachable by link, not worth indexing. */
  noindex?: boolean;
};

// PostgREST table + columns + canonical path per detail type. `filter` is an
// extra PostgREST predicate (defense-in-depth: never expose private content meta
// even if RLS is misconfigured).
export const TYPE_CONFIG: Record<
  DetailType,
  {
    table: string;
    select: string;
    path: string;
    filter?: string;
    /** Column the address names; "id" unless stated. */
    key?: string;
  }
> = {
  job: {
    table: "jobs",
    select:
      "title,company,location,country,description,category,employment_type,duration,perks,listed,source,salary_amount,salary_currency,salary_frequency,created_at,valid_until,apply_url",
    path: "/marketplace/jobs",
  },
  listing: {
    table: "listings",
    select: "title,description,category,condition,photos",
    path: "/marketplace/listings",
    filter: "status=neq.deleted",
  },
  travel_log: {
    table: "travel_logs",
    select: "title,content,location,photos,language,created_at,updated_at",
    path: "/travel-logs",
    filter: "visibility=eq.PUBLIC",
  },
  travel_plan: {
    table: "travel_plans",
    select: "title,notes,destinations",
    path: "/travel",
    filter: "visibility=eq.PUBLIC",
  },
  // A view that holds only employers with an approved review.
  employer: {
    table: "public_employers",
    select: "title:name,town,country_code,rating,review_count",
    path: "/employers",
    key: "slug",
  },
  question: {
    table: "public_questions",
    select:
      "title,body,country_code,place,tags,answer_count,created_at,top_answers",
    path: "/questions",
  },
  spot: {
    table: "outdoor_spots",
    select: "title:name,note,kind,lat,lng,access,free",
    path: "/stays/outdoors",
  },
  // Holds only members who let search engines keep their profile.
  member: {
    table: "public_portfolios",
    select: "title,bio,entries",
    path: "/users",
  },
};

/** The same switch the app reads, see src/settings/features.ts. */
export const featureOn = (feature: string): boolean =>
  !(process.env.VITE_DISABLED_FEATURES ?? "")
    .split(",")
    .map((id) => id.trim())
    .includes(feature);
export const employersEnabled = (): boolean => featureOn("employers");

type ShownEntry = {
  title: string;
  country_code: string | null;
  from_year: number | null;
  to_year: number | null;
  details: string | null;
};

function memberMeta(
  entity: Record<string, unknown>,
  name: string,
  canonical: string
): PageMeta {
  const bio = (entity.bio as string | null) ?? "";
  const entries = ((entity.entries as ShownEntry[] | null) ?? []).map((entry) =>
    [
      entry.title,
      countryName(entry.country_code),
      [entry.from_year, entry.to_year].filter(Boolean).join("–"),
      entry.details,
    ]
      .filter(Boolean)
      .join(", ")
  );
  const description = truncate(bio || entries.join("; "));
  return {
    title: name,
    description,
    image: DEFAULT_IMAGE,
    canonical,
    ogType: "website",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      url: canonical,
      mainEntity: { "@type": "Person", name, description },
    },
    bodyHtml: contentHtml({
      heading: name,
      facts: [["Written by", "the member, not checked"]],
      text: [bio, ...entries].filter(Boolean).join("\n\n"),
      links: [[`${SITE}/community`, "Community"]],
    }),
  };
}

type TopAnswer = {
  body: string;
  helpful: number;
  accepted: boolean | null;
  created_at: string;
};

/** The question with its answers, for readers that do not run JavaScript. */
function questionMeta(
  entity: Record<string, unknown>,
  title: string,
  canonical: string
): PageMeta {
  const body = (entity.body as string) || title;
  const answers = (entity.top_answers as TopAnswer[] | null) ?? [];
  const place = [entity.place, countryName(entity.country_code as string)]
    .filter(Boolean)
    .join(", ");
  const markup = ({ body: text, helpful, created_at }: TopAnswer) => ({
    "@type": "Answer",
    text,
    upvoteCount: helpful,
    datePublished: created_at,
    url: canonical,
  });
  const accepted = answers.find((answer) => answer.accepted);
  const others = answers.filter((answer) => answer !== accepted);
  return {
    title,
    description: truncate(entity.body ? body : `${title} ${place}`),
    image: DEFAULT_IMAGE,
    canonical,
    ogType: "website",
    noindex: answers.length === 0,
    ...(answers.length > 0 && {
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "QAPage",
        mainEntity: {
          "@type": "Question",
          name: title,
          text: body,
          answerCount: entity.answer_count,
          datePublished: entity.created_at,
          ...(accepted && { acceptedAnswer: markup(accepted) }),
          ...(others.length > 0 && { suggestedAnswer: others.map(markup) }),
        },
      },
    }),
    bodyHtml: contentHtml({
      heading: title,
      facts: [
        ["Place", place],
        ["Answers", String(entity.answer_count ?? 0)],
      ],
      text: [entity.body, ...answers.map((answer) => answer.body)]
        .filter(Boolean)
        .join("\n\n"),
      links: [[`${SITE}/questions`, "All questions"]],
    }),
  };
}

const SPOT_KINDS: Record<string, string> = {
  tent: "Place for a tent",
  vehicle: "Place for a car or van",
  shelter: "Shelter",
  water: "Drinking water",
};
const SPOT_ACCESS: Record<string, string> = {
  allowed: "Official or signed, says the member",
  asked: "The owner agreed, says the member",
  unknown: "Not known",
};

/** A place outdoors a member put on the map. */
function spotMeta(
  entity: Record<string, unknown>,
  name: string,
  canonical: string
): PageMeta {
  const note = String(entity.note ?? "");
  const kind = SPOT_KINDS[String(entity.kind)] ?? "Place outdoors";
  const { lat, lng, free } = entity;
  return {
    title: `${name}: ${kind.toLowerCase()}`,
    description: truncate(note),
    image: DEFAULT_IMAGE,
    canonical,
    ogType: "website",
    noindex: note.length < NOTE_WORTH_FINDING,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Place",
      name,
      description: note,
      url: canonical,
      geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lng },
      ...(typeof free === "boolean" && { isAccessibleForFree: free }),
    },
    bodyHtml: contentHtml({
      heading: name,
      facts: [
        ["What is there", kind],
        ["Position", `${lat}, ${lng}`],
        ["Who allows it", SPOT_ACCESS[String(entity.access)] ?? ""],
      ],
      text: note,
      links: [[`${SITE}/stays/outdoors`, "Map of places to sleep outdoors"]],
    }),
  };
}

function employerMeta(
  entity: Record<string, unknown>,
  name: string,
  canonical: string
): PageMeta {
  const town = String(entity.town ?? "");
  const country = countryName(entity.country_code as string);
  const reviews = Number(entity.review_count);
  const rating = Number(entity.rating).toFixed(1);
  const counted = `${reviews} ${reviews === 1 ? "review" : "reviews"}`;
  const summary = `${counted} by travellers who worked at ${name} in ${town}. Average rating ${rating} of 5.`;
  return {
    title: `${name}, ${town}: working there`,
    description: truncate(summary),
    image: DEFAULT_IMAGE,
    canonical,
    ogType: "website",
    bodyHtml: contentHtml({
      heading: `${name}, ${town}`,
      facts: [
        ["Country", country],
        ["Rating", `${rating} of 5`],
        ["Reviews", String(reviews)],
      ],
      text: summary,
      links: [[`${SITE}/employers`, "All reviewed employers"]],
    }),
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function truncate(value: string, max = MAX_DESC): string {
  const clean = (value || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

const EMPLOYMENT_TYPE_MAP: Record<string, string> = {
  FULL_TIME: "FULL_TIME",
  PART_TIME: "PART_TIME",
};

const SALARY_UNIT_MAP: Record<string, string> = {
  hourly: "HOUR",
  daily: "DAY",
  weekly: "WEEK",
  monthly: "MONTH",
  yearly: "YEAR",
};

// Fixed short-term contracts are temporary engagements in Google's taxonomy —
// classic backpacker/seasonal work. Emitted alongside the hours type.
const TEMPORARY_DURATIONS = new Set(["1-3 months", "3-6 months"]);

/** Only what the advert states; Google accepts an array of values. */
function employmentTypes(e: Record<string, unknown>): string[] {
  const hours = EMPLOYMENT_TYPE_MAP[(e.employment_type as string) ?? ""];
  const types = hours ? [hours] : [];
  if (TEMPORARY_DURATIONS.has((e.duration as string) ?? "")) {
    types.push("TEMPORARY");
  }
  return types;
}

/** The last day is still open, as in src/utils/job-expiry.ts. */
const hasExpired = (e: Record<string, unknown>): boolean =>
  Boolean(e.valid_until) &&
  String(e.valid_until) < new Date().toISOString().slice(0, 10);

const TRUNCATED = /(?:…|\.\.\.)\s*$/;

/**
 * Google wants the complete advert, a named employer, a country and a date. A job without
 * them gets no JobPosting markup rather than invented values: incomplete
 * postings put the whole site's job markup at risk.
 */
function qualifiesForJobPosting(e: Record<string, unknown>): boolean {
  const description = (e.description as string) ?? "";
  return Boolean(
    e.company &&
      e.listed !== false &&
      !hasExpired(e) &&
      e.created_at &&
      // Also for remote work: Google asks from where people may apply.
      e.country &&
      description.length > 100 &&
      !TRUNCATED.test(description) &&
      (e.location || e.category === "remote")
  );
}

function jobJsonLd(
  e: Record<string, unknown>,
  description: string,
  id: string
): Record<string, unknown> {
  const salaryAmount = e.salary_amount as number | null;
  const isRemote = (e.category as string) === "remote";
  const location = (e.location as string) || "";
  const country = (e.country as string) || "";
  const types = employmentTypes(e);
  const payUnit = SALARY_UNIT_MAP[(e.salary_frequency as string) ?? ""];

  const base: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: e.title,
    description,
    identifier: {
      "@type": "PropertyValue",
      name: "Backpacker Portal",
      value: id,
    },
    hiringOrganization: {
      "@type": "Organization",
      name: e.company,
    },
    ...(types.length > 0 ? { employmentType: types } : {}),
    directApply: false,
    datePosted: ((e.created_at as string) ?? "").split("T")[0],
    ...(e.valid_until ? { validThrough: e.valid_until } : {}),
    ...(salaryAmount && e.salary_currency && payUnit
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: e.salary_currency,
            value: {
              "@type": "QuantitativeValue",
              value: salaryAmount,
              unitText: payUnit,
            },
          },
        }
      : {}),
  };

  // Remote roles are flagged TELECOMMUTE; a physical jobLocation is added only
  // when we actually have a place. Non-remote roles always carry a location.
  if (isRemote) {
    base.jobLocationType = "TELECOMMUTE";
    base.applicantLocationRequirements = {
      "@type": "Country",
      name: countryName(country),
    };
  } else {
    base.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: location,
        addressCountry: country,
      },
    };
  }

  return base;
}

const TAG_REGEX = /<[^>]+>/g;
const HTTP_URL = /^https?:\/\//i;
const PARAGRAPH_SPLIT = /\n\s*\n|\r\n\s*\r\n/;
const ROOT_REGEX = /<div id="root"><\/div>/;

/**
 * Plain, readable HTML for the detail page. Crawlers that do not run
 * JavaScript (most AI assistants and answer engines) otherwise receive an
 * empty <div id="root">. React replaces this markup when the app mounts.
 */
function contentHtml(opts: {
  heading: string;
  facts: [string, string][];
  text: string;
  links: [string, string][];
}): string {
  const facts = opts.facts
    .filter(([, value]) => value)
    .map(
      ([label, value]) =>
        `<li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</li>`
    )
    .join("");
  const paragraphs = opts.text
    .replace(TAG_REGEX, " ")
    .split(PARAGRAPH_SPLIT)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("");
  const links = opts.links
    .map(
      ([href, label]) =>
        `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`
    )
    .join(" · ");
  return `<article style="max-width:760px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;line-height:1.6"><h1>${escapeHtml(
    opts.heading
  )}</h1>${facts ? `<ul>${facts}</ul>` : ""}${paragraphs}<nav>${links}</nav></article>`;
}

function salaryText(e: Record<string, unknown>): string {
  if (!e.salary_amount) {
    return "";
  }
  const parts = [e.salary_amount, e.salary_currency].filter(Boolean).join(" ");
  return e.salary_frequency ? `${parts} per ${e.salary_frequency}` : parts;
}

/** Places readable content into the shell, until the app replaces it. */
export const injectBody = (html: string, body: string): string =>
  html.replace(ROOT_REGEX, () => `<div id="root">${body}</div>`);

/** Build entity-specific meta. Returns null when the entity is unusable. */
export function buildMeta(
  type: DetailType,
  entity: Record<string, unknown>,
  id: string
): PageMeta | null {
  const title = (entity.title as string) ?? "";
  if (!title) {
    return null;
  }
  const canonical = `${SITE}${TYPE_CONFIG[type].path}/${id}`;
  const photos = entity.photos as string[] | undefined;
  const image = photos?.[0] ?? DEFAULT_IMAGE;

  if (type === "employer") {
    return employerMeta(entity, title, canonical);
  }

  if (type === "member") {
    return memberMeta(entity, title, canonical);
  }

  if (type === "question") {
    return questionMeta(entity, title, canonical);
  }

  if (type === "spot") {
    return spotMeta(entity, title, canonical);
  }

  if (type === "job") {
    const rawDescription =
      (entity.description as string) || `${title} at ${entity.company}`;
    // Meta tags get a short snippet; Google for Jobs wants the full text.
    const metaDescription = truncate(rawDescription);
    const fullDescription = rawDescription.replace(/\s+/g, " ").trim();
    return {
      title: `${title}${entity.company ? ` @ ${entity.company}` : ""}`,
      description: metaDescription,
      image: DEFAULT_IMAGE,
      canonical,
      ogType: "website",
      ...(qualifiesForJobPosting(entity)
        ? { jsonLd: jobJsonLd(entity, fullDescription, id) }
        : {}),
      noindex:
        entity.listed === false ||
        hasExpired(entity) ||
        !isWorthASearchResult({
          title,
          source: entity.source as string | null,
          perks: entity.perks as string[] | null,
        }),
      bodyHtml: contentHtml({
        heading: `${title}${entity.company ? ` at ${entity.company}` : ""}`,
        facts: [
          ["Company", (entity.company as string) ?? ""],
          ["Location", (entity.location as string) ?? ""],
          ["Country", countryName(entity.country as string)],
          [
            "Mentions",
            ((entity.perks as string[]) ?? []).map(perkLabel).join(", "),
          ],
          ["Category", (entity.category as string) ?? ""],
          ["Type", (entity.employment_type as string) ?? ""],
          ["Duration", (entity.duration as string) ?? ""],
          ["Pay", salaryText(entity)],
          ["Posted", ((entity.created_at as string) ?? "").slice(0, 10)],
        ],
        text: rawDescription,
        links: [
          ...(HTTP_URL.test((entity.apply_url as string) ?? "")
            ? ([
                [entity.apply_url as string, "Apply on the original posting"],
              ] as [string, string][])
            : []),
          [canonical, "View on Backpacker Portal"],
          [`${SITE}/marketplace/jobs`, "Browse all travel jobs"],
        ],
      }),
    };
  }

  const raw =
    (entity.description as string) ||
    // Signs of headings are for the app, see src/components/travel-logs/story-text.tsx.
    ((entity.content as string) ?? "").replace(/^##\s+/gm, "") ||
    (entity.notes as string) ||
    (Array.isArray(entity.destinations)
      ? (entity.destinations as string[]).join(", ")
      : "") ||
    title;
  const story =
    type === "travel_log"
      ? {
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: title,
            url: canonical,
            image,
            datePublished: entity.created_at,
            dateModified: entity.updated_at,
            ...(entity.language ? { inLanguage: entity.language } : {}),
            publisher: { "@type": "Organization", name: "Backpacker Portal" },
          },
        }
      : {};
  return {
    ...story,
    title,
    description: truncate(raw),
    bodyHtml: contentHtml({
      heading: title,
      facts: [
        ["Location", (entity.location as string) ?? ""],
        ["Category", (entity.category as string) ?? ""],
        ["Condition", (entity.condition as string) ?? ""],
      ],
      text: raw,
      links: [[`${SITE}${TYPE_CONFIG[type].path}`, "Browse more"]],
    }),
    image,
    canonical,
    ogType:
      type === "travel_log" || type === "travel_plan" ? "article" : "website",
  };
}

function metaTag(attr: "name" | "property", key: string, content: string) {
  return `<meta ${attr}="${key}" content="${escapeHtml(content)}">`;
}

/** Rewrite the shell <head> with entity-specific tags. */
export function injectMeta(html: string, meta: PageMeta): string {
  const fullTitle = `${meta.title} | Backpacker Portal`;
  const tags = [
    metaTag("name", "description", meta.description),
    metaTag("property", "og:title", fullTitle),
    metaTag("property", "og:description", meta.description),
    metaTag("property", "og:type", meta.ogType),
    metaTag("property", "og:url", meta.canonical),
    metaTag("property", "og:image", meta.image),
    metaTag("name", "twitter:card", "summary_large_image"),
    metaTag("name", "twitter:title", fullTitle),
    metaTag("name", "twitter:description", meta.description),
    metaTag("name", "twitter:image", meta.image),
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}">`,
    ...(meta.noindex ? [metaTag("name", "robots", "noindex, follow")] : []),
    ...(meta.jsonLd
      ? [
          // Escape "<" so a "</script>" inside scraped text cannot break out.
          `<script type="application/ld+json">${JSON.stringify(
            meta.jsonLd
          ).replace(/</g, "\\u003c")}</script>`,
        ]
      : []),
  ].join("\n    ");

  // Replace the static <title>, then drop the static OG/description/canonical
  // tags we are overriding, and inject the fresh set before </head>.
  // Replacer functions, not strings: "$" sequences in a job title would
  // otherwise be expanded by String.replace.
  const titleTag = `<title>${escapeHtml(fullTitle)}</title>`;
  let out = html.replace(TITLE_REGEX, () => titleTag);
  out = out.replace(
    /<meta\s+(?:name="description"|property="og:(?:title|description|type|url|image)"|name="twitter:(?:card|title|description|image)")[^>]*>/gi,
    ""
  );
  out = out.replace(/<link\s+rel="canonical"[^>]*>/gi, "");
  if (meta.noindex) {
    out = out.replace(ROBOTS_REGEX, "");
  }
  if (meta.bodyHtml) {
    out = injectBody(out, meta.bodyHtml);
  }
  return out.replace(HEAD_CLOSE_REGEX, () => `    ${tags}\n  </head>`);
}
