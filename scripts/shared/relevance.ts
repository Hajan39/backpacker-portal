/**
 * Decides whether a listing is short-term / seasonal work for travellers, and
 * which app category it belongs to. All matching is on word boundaries, so
 * "ski" does not match "skills" and "care" does not match "career".
 */
import { CATEGORY_MAPPING } from "./types.ts";

export type TravelJobInput = {
  title: string;
  company?: string | null;
  description?: string | null;
  tags?: string[];
  contractType?: string | null;
  salaryFrequency?: string | null;
};

const SEPARATORS = /[\s-]+/g;

/** Whole-word matcher that also accepts a plural. */
function wordRegex(keyword: string): RegExp {
  const body = keyword.replace(SEPARATORS, "[\\s-]+");
  const plural = keyword.endsWith("s") ? "(?:es)?" : "s?";
  return new RegExp(`(?<![a-z0-9])${body}${plural}(?![a-z0-9])`, "i");
}

const matchers = (keywords: string[]): RegExp[] => keywords.map(wordRegex);
const hasAny = (text: string, list: RegExp[]): boolean =>
  list.some((re) => re.test(text));

// Signals that only travel / short-term work uses.
const UNAMBIGUOUS_KEYWORDS = [
  "working holiday",
  "backpacker",
  "wwoof",
  "wwoofer",
  "wwoofing",
  "work exchange",
  "work and travel",
];

const STRONG = matchers([
  ...UNAMBIGUOUS_KEYWORDS,
  "seasonal",
  "hostel",
  "harvest",
  "fruit picking",
  "fruit picker",
  "fruit packing",
  "au pair",
  "ski season",
  "ski resort",
  "ski instructor",
  "snowboard instructor",
  "summer camp",
  "summer season",
  "winter season",
  "camp counselor",
  "camp counsellor",
  "tour guide",
  "farm hand",
  "farmhand",
  "farm work",
  "farm worker",
]);

const UNAMBIGUOUS = matchers(UNAMBIGUOUS_KEYWORDS);
// "You are open to working holidays and weekends" is not a working holiday.
const WORKING_ON_HOLIDAYS =
  /\b(?:open to|available for|including) working holidays?\b/gi;

// A travel requirement is not an invitation to a Work and Travel program.
const REQUIRED_TRAVEL = /\bwork and travel (?:is |are )?required\b/gi;

// "Seasonal" alone also describes holiday help in a local shop or warehouse.
const TRAVEL_SPECIFIC = STRONG.filter((re) => !re.test("seasonal"));

// Ordinary local jobs that travellers do not move for.
const LOCAL_ROUTINE = matchers([
  "sales associate",
  "sales assistant",
  "store associate",
  "retail associate",
  "warehouse",
  "package handler",
  "driver helper",
  "driver",
  "merchandiser",
  "stocker",
  "cashier",
  "customer service",
  "customer relations",
  "account associate",
  "sales representative",
  "sales rep",
  "teller",
  "security officer",
  "security guard",
  "care home",
  "sourcing only",
  "babysitter",
  "child care",
  "childcare",
  "assistant educator",
  "school chef",
  "school cook",
  "care center",
  "care centre",
  "patient services",
  "parking enforcer",
  "development officer",
  "market specialist",
  "design lead",
  "negotiator",
  "seasonal associate",
  "merchandise associate",
]);

// Never traveller work, whatever else the text says: licensed medical and tax
// roles, insurance agencies named "Farm", and gig-app sign-up adverts.
const NEVER = [
  ...matchers([
    "technologist",
    "sonographer",
    "surgical",
    "radiology",
    "physician",
    "surgeon",
    "nurse practitioner",
    "registered nurse",
    "np",
    "critical care",
    "rn",
    "locum",
    "physiotherapist",
    "veterinarian",
    "dentist",
    "pharmacist",
    "underwriter",
    "tax professional",
    "tax preparer",
    "tax associate",
    "state farm",
    "farm bureau",
    "farm credit",
    "farmers insurance",
  ]),
  /\b(?:uber|lyft|doordash|instacart|grubhub|deliveroo|skipthedishes)\b/i,
];

// Typical traveller work, but also common in ordinary permanent jobs.
const WEAK = matchers([
  "farm",
  "orchard",
  "vineyard",
  "winery",
  "kiwifruit",
  "dairy",
  "ranch",
  "ski",
  "snowboard",
  "resort",
  "lodge",
  "camp",
  "outdoor",
  "adventure",
  "national park",
  "conservation",
  "bar",
  "bartender",
  "barista",
  "waiter",
  "waitress",
  "waitstaff",
  "kitchen",
  "kitchenhand",
  "dishwasher",
  "housekeeper",
  "housekeeping",
  "hotel",
  "cafe",
  "café",
  "chef",
  "cook",
  "receptionist",
  "lifeguard",
  "deckhand",
  "picker",
  "packer",
  "labourer",
  "nanny",
  "guide",
  "instructor",
  "event staff",
  "festival",
  "fundraiser",
]);

// Professional / senior roles that are not traveller work on their own.
const DENY = matchers([
  "technician",
  "engineer",
  "manager",
  "director",
  "analyst",
  "developer",
  "programmer",
  "accountant",
  "auditor",
  "controller",
  "architect",
  "consultant",
  "specialist",
  "coordinator",
  "leader",
  "administrator",
  "executive",
  "recruiter",
  "attorney",
  "lawyer",
  "solicitor",
  "physician",
  "surgeon",
  "dentist",
  "pharmacist",
  "therapist",
  "psychologist",
  "scientist",
  "professor",
  "lecturer",
  "superintendent",
  "nurse practitioner",
  "industry placement",
  "head of",
  "vice president",
  "senior",
  "principal",
  "supervisor",
  "superviser",
  "head chef",
  "executive chef",
  "registered",
  "mechanic",
  "electrician",
  "plumber",
]);

const SHORT_PAY_PERIODS = new Set(["hourly", "daily", "weekly"]);
const THRESHOLD = 2;

function titleScore(title: string): number {
  if (hasAny(title, STRONG)) {
    return 3;
  }
  return hasAny(title, WEAK) ? 2 : 0;
}

// Not the island of that name, which has a resort.
const CHRISTMAS = /\b(?:christmas|xmas)\b(?! island)/i;
const SEPTEMBER = 8;

/** Work for Christmas is looked for in autumn; in January it is over. */
export function isOutOfSeason(title: string, today: Date): boolean {
  return CHRISTMAS.test(title) && today.getUTCMonth() < SEPTEMBER;
}

export function isTravelJob(input: TravelJobInput): boolean {
  const title = input.title ?? "";
  const body = `${input.description ?? ""} ${(input.tags ?? []).join(" ")}`
    .replace(WORKING_ON_HOLIDAYS, "")
    .replace(REQUIRED_TRAVEL, "");

  if (hasAny(`${title} ${input.company ?? ""}`, NEVER)) {
    return false;
  }
  // Professional and everyday local titles need an explicit travel signal.
  if (hasAny(title, LOCAL_ROUTINE)) {
    return hasAny(title, TRAVEL_SPECIFIC) || hasAny(body, UNAMBIGUOUS);
  }
  if (hasAny(title, DENY)) {
    return hasAny(title, STRONG) || hasAny(body, UNAMBIGUOUS);
  }

  let score = titleScore(title);
  if (hasAny(body, STRONG)) {
    score += 2;
  }
  if (input.contractType === "permanent") {
    score -= 1;
  }
  if (SHORT_PAY_PERIODS.has(input.salaryFrequency ?? "")) {
    score += 1;
  }
  return score >= THRESHOLD;
}

const TITLE_WEIGHT = 3;
const CATEGORY_MATCHERS = Object.entries(CATEGORY_MAPPING).map(
  ([keyword, category]) => ({ category, re: wordRegex(keyword) })
);

/** Highest-scoring category; title matches outweigh description matches. */
export function detectCategory(title: string, description = ""): string {
  const scores = new Map<string, number>();
  for (const { category, re } of CATEGORY_MATCHERS) {
    // A "remote" place or a passing mention does not make the job remote work.
    const inText = category !== "remote" && re.test(description);
    const score = (re.test(title) ? TITLE_WEIGHT : 0) + (inText ? 1 : 0);
    if (score > 0) {
      scores.set(category, (scores.get(category) ?? 0) + score);
    }
  }
  let best = "other";
  let bestScore = 0;
  for (const [category, score] of scores) {
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }
  return best;
}
