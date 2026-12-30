/**
 * Read-only access to the public job list, shared by the landing pages, the
 * JSON/Markdown/RSS exports, the MCP server and the weekly alerts.
 */

export const SITE = "https://www.backpackerportal.com";

export const CATEGORIES: Record<string, { title: string; blurb: string }> = {
  hospitality: {
    title: "Hospitality jobs",
    blurb: "Bar, hostel, restaurant and resort work for travelers.",
  },
  agriculture: {
    title: "Farm & agriculture jobs",
    blurb: "Fruit picking, harvest and farm work, the classic backpacker job.",
  },
  tourism: {
    title: "Tourism jobs",
    blurb: "Tours, camps, ski resorts and other travel-industry work.",
  },
  retail: { title: "Retail jobs", blurb: "Shop and retail work." },
  construction: {
    title: "Construction & labouring jobs",
    blurb: "Hands-on construction, labouring and trades work.",
  },
  healthcare: { title: "Healthcare jobs", blurb: "Care and healthcare work." },
  education: {
    title: "Teaching & education jobs",
    blurb: "Teaching, instructing and childcare work abroad.",
  },
  remote: {
    title: "Remote jobs for travelers",
    blurb: "Work you can do from anywhere.",
  },
  other: { title: "Travel jobs", blurb: "Seasonal and travel work." },
};

type Country = { code: string; name: string };

export const COUNTRIES: Record<string, Country> = {
  "new-zealand": { code: "NZ", name: "New Zealand" },
  australia: { code: "AU", name: "Australia" },
  canada: { code: "CA", name: "Canada" },
  "united-kingdom": { code: "GB", name: "the United Kingdom" },
  "united-states": { code: "US", name: "the United States" },
  ireland: { code: "IE", name: "Ireland" },
  "south-africa": { code: "ZA", name: "South Africa" },
  japan: { code: "JP", name: "Japan" },
  thailand: { code: "TH", name: "Thailand" },
  vietnam: { code: "VN", name: "Vietnam" },
  indonesia: { code: "ID", name: "Indonesia" },
  philippines: { code: "PH", name: "the Philippines" },
  spain: { code: "ES", name: "Spain" },
  portugal: { code: "PT", name: "Portugal" },
  france: { code: "FR", name: "France" },
  germany: { code: "DE", name: "Germany" },
  austria: { code: "AT", name: "Austria" },
  switzerland: { code: "CH", name: "Switzerland" },
  italy: { code: "IT", name: "Italy" },
  greece: { code: "GR", name: "Greece" },
  croatia: { code: "HR", name: "Croatia" },
  netherlands: { code: "NL", name: "the Netherlands" },
  norway: { code: "NO", name: "Norway" },
  iceland: { code: "IS", name: "Iceland" },
  mexico: { code: "MX", name: "Mexico" },
  "costa-rica": { code: "CR", name: "Costa Rica" },
  argentina: { code: "AR", name: "Argentina" },
  colombia: { code: "CO", name: "Colombia" },
  peru: { code: "PE", name: "Peru" },
};

type Perk = { value: string; label: string; title: string; blurb: string };

/** Keyed by URL slug. */
export const PERKS: Record<string, Perk> = {
  accommodation: {
    value: "accommodation",
    label: "Accommodation",
    title: "Jobs with accommodation",
    blurb:
      "Jobs whose advert mentions accommodation. Check whether it is free or taken out of your pay.",
  },
  "no-experience": {
    value: "no_experience",
    label: "No experience needed",
    title: "Travel jobs with no experience needed",
    blurb: "Jobs that say no experience is needed or that training is given.",
  },
  seasonal: {
    value: "seasonal",
    label: "Seasonal",
    title: "Seasonal jobs",
    blurb: "Harvest, summer and winter season work.",
  },
  "working-holiday": {
    value: "working_holiday",
    label: "Working holiday",
    title: "Working holiday jobs",
    blurb: "Jobs that mention working-holiday makers or backpackers.",
  },
  ski: {
    value: "ski",
    label: "Ski & winter",
    title: "Ski season jobs",
    blurb: "Work in ski resorts: lifts, lodges, rentals, kitchens and lessons.",
  },
  summer: {
    value: "summer",
    label: "Summer",
    title: "Summer jobs",
    blurb: "Summer camp, resort and farm work.",
  },
  "visa-sponsorship": {
    value: "visa_sponsorship",
    label: "Visa sponsorship",
    title: "Travel jobs with visa sponsorship",
    blurb: "Jobs that mention visa sponsorship. Confirm it with the employer.",
  },
  "immediate-start": {
    value: "immediate_start",
    label: "Immediate start",
    title: "Travel jobs starting now",
    blurb: "Jobs that ask for an immediate start.",
  },
  meals: {
    value: "meals",
    label: "Meals",
    title: "Travel jobs with meals",
    blurb: "Jobs that mention meals.",
  },
};

export const PERK_VALUES = Object.values(PERKS).map((p) => p.value);
const PERK_LABELS = new Map(
  Object.values(PERKS).map((p) => [p.value, p.label])
);
export const perkLabel = (value: string): string =>
  PERK_LABELS.get(value) ?? value;

const COUNTRY_CODE = /^[A-Z]{2}$/;
const LEADING_ARTICLE = /^the\s+/;
const COUNTRY_NAMES = new Map<string, Intl.DisplayNames>();

/** "AU", "australia", "New Zealand" or "the United Kingdom" → ISO code. */
export function countryCode(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim();
  const upper = raw.toUpperCase();
  if (COUNTRY_CODE.test(upper)) {
    return upper === "UK" ? "GB" : upper;
  }
  const slug = raw
    .toLowerCase()
    .replace(LEADING_ARTICLE, "")
    .replace(/\s+/g, "-");
  if (slug === "usa") {
    return "US";
  }
  return COUNTRIES[slug]?.code ?? null;
}

export function countryName(
  code: string | null | undefined,
  language = "en"
): string {
  if (!(code && COUNTRY_CODE.test(code))) {
    return "";
  }
  const names =
    COUNTRY_NAMES.get(language) ??
    new Intl.DisplayNames([language], { type: "region" });
  COUNTRY_NAMES.set(language, names);
  return names.of(code) ?? code;
}

export type JobRow = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  country: string | null;
  category: string;
  duration: string | null;
  perks: string[] | null;
  salary_amount: number | null;
  salary_currency: string | null;
  salary_frequency: string | null;
  description: string;
  apply_url: string | null;
  source: string | null;
  created_at: string | null;
  updated_at?: string | null;
  valid_until: string | null;
};

// Everyday jobs of a town that seasonal feeds bring along, and office work.
const LOCAL_WORK =
  /\b(?:retail|sales|store(?:room)? (?:clerk|associate|manager|assistant)|cashiers?|merchandis\w+|stockers?|fulfil+ment|warehouse|designers?|photographers?|engineers?|developers?|researchers?|accountants?|accounts?|accounting|finance|tax|bookkeep\w+|planners?|recruiters?|analysts?|(?:product|client|technical|market) (?:manager|executive|consultant|specialist)|nurses?|pre-?school|santa (?:performer|claus)|hair models?|snow (?:(?:and|&) ice|removal|shovel\w*)|doorman|assembler)\b/i;
const TRAVEL_WORK =
  /\b(?:backpackers?|working holiday|hostels?|harvest\w*|pick(?:ers?|ing)|pack(?:ers?|house)|orchards?|vineyards?|farm\w*|dairy|ski\w*|snowboard\w*|season pass|alpine|mountain|resorts?|lodges?|camps?)\b/i;
const TRAVEL_PERKS = [
  "accommodation",
  "working_holiday",
  "ski",
  "visa_sponsorship",
];

/**
 * Whether a search engine should keep the page of this advert. Imported ones
 * that nobody travels for stay on the site, but make it look like any other job
 * board. What members write themselves always counts.
 */
export function isWorthASearchResult(job: {
  title: string;
  source?: string | null;
  perks?: string[] | null;
}): boolean {
  if (!job.source) {
    return true;
  }
  // Its remote office work has nothing to do with travelling.
  if (job.source === "remoteok") {
    return false;
  }
  return (
    !LOCAL_WORK.test(job.title) ||
    TRAVEL_WORK.test(job.title) ||
    TRAVEL_PERKS.some((perk) => job.perks?.includes(perk))
  );
}

/** A page with one or two adverts is too thin to offer to a search engine. */
export const MIN_LANDING_JOBS = 3;

export const JOB_COLUMNS =
  "id,title,company,location,country,category,duration,perks,salary_amount,salary_currency,salary_frequency,description,apply_url,source,created_at,updated_at,valid_until";

export type JobQuery = {
  q?: string;
  location?: string;
  country?: string | null;
  category?: string;
  perks?: string[];
  limit?: number;
  offset?: number;
};

// Characters with a meaning in PostgREST filter syntax.
const FILTER_SYNTAX_CHARS = /[,()"\\%*]/g;
const MAX_TERM_LENGTH = 80;
export const MAX_LIMIT = 50;
/** Pages start here at the latest; there are far fewer jobs than this. */
export const MAX_JOB_OFFSET = 10_000;
const TIMEOUT_MS = 10_000;

export function cleanTerm(value: string | null | undefined): string {
  return (value ?? "")
    .replace(FILTER_SYNTAX_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TERM_LENGTH);
}

const DIGITS = /^\d{1,9}$/;

const isOffset = (value: number) =>
  Number.isSafeInteger(value) && value >= 0 && value <= MAX_JOB_OFFSET;

/** Null when it is not a whole number up to the limit. Missing is the start. */
export function parseOffset(value: string | null): number | null {
  if (!value) {
    return 0;
  }
  const offset = DIGITS.test(value) ? Number(value) : Number.NaN;
  return isOffset(offset) ? offset : null;
}

/** Reads ?q=&location=&country=&category=&perks=a,b&limit=&offset=. */
export function parseJobQuery(params: URLSearchParams): JobQuery {
  const category = params.get("category") ?? "";
  const perks = (params.get("perks") ?? "")
    .split(",")
    .map((p) => PERKS[p.trim()]?.value ?? p.trim())
    .filter((p) => PERK_VALUES.includes(p));
  return {
    q: cleanTerm(params.get("q")),
    location: cleanTerm(params.get("location")),
    country: countryCode(params.get("country")),
    category: Object.hasOwn(CATEGORIES, category) ? category : undefined,
    perks,
    limit: Number(params.get("limit")) || undefined,
    offset: parseOffset(params.get("offset")) || undefined,
  };
}

const today = (): string => new Date().toISOString().slice(0, 10);

export function buildJobParams(query: JobQuery): URLSearchParams {
  const params = new URLSearchParams({
    select: JOB_COLUMNS,
    listed: "is.true",
    or: `(valid_until.is.null,valid_until.gte.${today()})`,
    order: "created_at.desc,id",
    limit: String(
      Math.min(Math.max(Math.trunc(query.limit ?? MAX_LIMIT), 1), MAX_LIMIT)
    ),
  });
  const q = cleanTerm(query.q);
  if (q) {
    // Every word has to appear somewhere: "barista sydney" finds a barista
    // job located in Sydney.
    const words = q.split(" ").slice(0, 6);
    const clauses = words.map(
      (w) =>
        `or(title.ilike.*${w}*,company.ilike.*${w}*,location.ilike.*${w}*,description.ilike.*${w}*)`
    );
    params.set("and", `(${clauses.join(",")})`);
  }
  const location = cleanTerm(query.location);
  if (location) {
    params.set("location", `ilike.*${location}*`);
  }
  if (query.country) {
    params.set("country", `eq.${query.country}`);
  }
  if (query.category) {
    params.set("category", `eq.${query.category}`);
  }
  if (query.perks?.length) {
    params.set("perks", `cs.{${query.perks.join(",")}}`);
  }
  if (query.offset && isOffset(query.offset)) {
    params.set("offset", String(query.offset));
  }
  return params;
}

export function restRequest(path: string): Promise<Response> {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!(url && key)) {
    throw new Error("Supabase is not configured");
  }
  return fetch(`${url}/rest/v1/${path}`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: "count=exact",
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/** One page of rows and how many there are. Throws on failure. */
export async function readPage<Row>(
  path: string,
  what: string
): Promise<{ rows: Row[]; total: number }> {
  const res = await restRequest(path);
  // A page that starts behind the last row is empty, not a failure.
  const behind = res.status === 416;
  if (!(res.ok || behind)) {
    throw new Error(`${what} failed: HTTP ${res.status}`);
  }
  const rows = behind ? [] : ((await res.json()) as Row[]);
  const total = Number(res.headers.get("content-range")?.split("/")[1]);
  return { rows, total: Number.isFinite(total) ? total : rows.length };
}

/** Newest matching jobs and how many match in total. Throws on failure. */
export async function findJobs(
  query: JobQuery
): Promise<{ jobs: JobRow[]; total: number }> {
  const { rows, total } = await readPage<JobRow>(
    `jobs?${buildJobParams(query)}`,
    "Job search"
  );
  return { jobs: rows, total };
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function findJob(id: string): Promise<JobRow | null> {
  if (!UUID.test(id)) {
    return null;
  }
  const res = await restRequest(`jobs?select=${JOB_COLUMNS}&id=eq.${id}`);
  if (!res.ok) {
    throw new Error(`Job lookup failed: HTTP ${res.status}`);
  }
  const [job] = (await res.json()) as JobRow[];
  return job ?? null;
}

export type Facet = { facet: string; value: string; jobs: number };

export async function findFacets(): Promise<Facet[]> {
  const res = await restRequest("rpc/job_facets");
  if (!res.ok) {
    throw new Error(`Facets failed: HTTP ${res.status}`);
  }
  return (await res.json()) as Facet[];
}

export const PERIODS: Record<string, string> = {
  hourly: "hour",
  daily: "day",
  weekly: "week",
  monthly: "month",
  yearly: "year",
};

export function payText(job: JobRow): string {
  if (!(job.salary_amount && job.salary_currency)) {
    return "";
  }
  const amount = new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(job.salary_amount);
  const period = PERIODS[job.salary_frequency ?? ""];
  return `${job.salary_currency} ${amount}${period ? ` per ${period}` : ""}`;
}

export const placeText = (job: JobRow, language = "en"): string => {
  const country = countryName(job.country, language);
  const location = job.location ?? "";
  // Adverts name the country in English.
  return [country, countryName(job.country)].some(
    (name) => !name || location.toLowerCase().includes(name.toLowerCase())
  )
    ? location
    : [location, country].filter(Boolean).join(", ");
};

export const jobUrl = (id: string): string => `${SITE}/marketplace/jobs/${id}`;

const TAGS = /<[^>]+>/g;

export function plainText(value: string, max = Number.POSITIVE_INFINITY) {
  const clean = value.replace(TAGS, " ").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/** The shape every machine-readable output uses. */
export function publicJob(job: JobRow, descriptionLength = 300) {
  return {
    id: job.id,
    title: job.title,
    company: job.company || null,
    location: placeText(job) || null,
    country: job.country,
    category: job.category,
    pay: payText(job) || null,
    duration: job.duration || null,
    perks: job.perks ?? [],
    posted: job.created_at?.slice(0, 10) ?? null,
    updated: job.updated_at?.slice(0, 10) ?? null,
    validUntil: job.valid_until ?? null,
    source: job.source,
    description: plainText(job.description, descriptionLength),
    url: jobUrl(job.id),
  };
}

export type PublicJob = ReturnType<typeof publicJob>;

const MARKDOWN_CHARS = /([\\`*_[\]<>#|])/g;
export const escapeMarkdown = (value: string): string =>
  value.replace(MARKDOWN_CHARS, "\\$1");

export function jobMarkdown(job: PublicJob): string {
  const facts = [
    job.company,
    job.location,
    job.pay,
    job.perks.map(perkLabel).join(", "),
    job.posted ? `posted ${job.posted}` : null,
  ]
    .filter((v): v is string => Boolean(v))
    .map(escapeMarkdown)
    .join(" · ");
  return `- [${escapeMarkdown(job.title)}](${job.url})${facts ? `\n  ${facts}` : ""}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
