export const EMPLOYER_KINDS = [
  "farm",
  "hostel",
  "hospitality",
  "ski",
  "other",
] as const;
export type EmployerKind = (typeof EMPLOYER_KINDS)[number];

export const TEXT_MIN = 30;
export const TEXT_MAX = 2000;
export const FIRST_YEAR = 2000;

export type EmployerChoice = {
  /** Set when an existing employer was picked. */
  slug?: string;
  name: string;
  town: string;
  country: string;
  kind: string;
};

export type ReviewDraft = {
  /** "YYYY-MM", or "" until both parts are chosen. */
  from: string;
  to: string;
  role: string;
  ratingPay: number;
  ratingConditions: number;
  /** 0: there was no accommodation. */
  ratingAccommodation: number;
  wouldReturn: boolean | null;
  text: string;
  showName: boolean;
};

export const EMPTY_DRAFT: ReviewDraft = {
  from: "",
  to: "",
  role: "",
  ratingPay: 0,
  ratingConditions: 0,
  ratingAccommodation: 0,
  wouldReturn: null,
  text: "",
  showName: false,
};

export type FormProblem = "required" | "dates" | "text";

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export const currentMonth = (now = new Date()): string =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

/** The first thing that keeps a review from being sent, or null. */
export function reviewProblem(
  employer: EmployerChoice,
  draft: ReviewDraft,
  now = new Date()
): FormProblem | null {
  const newEmployerMissing =
    !employer.slug &&
    (employer.name.trim().length < 2 ||
      !employer.town.trim() ||
      !employer.country ||
      !employer.kind);
  if (
    newEmployerMissing ||
    !MONTH.test(draft.from) ||
    !MONTH.test(draft.to) ||
    draft.role.trim().length < 2 ||
    !draft.ratingPay ||
    !draft.ratingConditions ||
    draft.wouldReturn === null
  ) {
    return "required";
  }
  if (draft.from > draft.to || draft.to > currentMonth(now)) {
    return "dates";
  }
  const length = draft.text.trim().length;
  return length < TEXT_MIN || length > TEXT_MAX ? "text" : null;
}

/** Translation key under `errors` for what the database answered. */
export function saveErrorKey(code: string | undefined): string {
  const keys: Record<string, string> = {
    "54000": "limit",
    "23505": "duplicate",
    P0002: "notFound",
    "23514": "invalid",
  };
  return keys[code ?? ""] ?? "save";
}
