import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";

type Tables = Database["public"]["Tables"];
export type Experience = Tables["member_experiences"]["Row"];
export const SECTIONS = ["travel", "work", "volunteer", "skills"] as const;
export type Section = (typeof SECTIONS)[number];

/** What the member switches on, one by one. Everything starts switched off. */
export const SWITCHES = [
  "show_travel",
  "show_work",
  "show_volunteer",
  "show_skills",
  "show_logs",
  "show_checked",
  "in_search",
] as const;
export type Switch = (typeof SWITCHES)[number];
export type Visibility = Record<Switch, boolean>;

export type ShownEntry = Pick<
  Experience,
  "id" | "title" | "country_code" | "from_year" | "to_year" | "details"
> & { section: Section };
export type Portfolio = {
  entries: ShownEntry[];
  logs: { id: string; title: string }[];
  checked: {
    name: string;
    town: string;
    country_code: string;
    position: string;
  }[];
  in_search: boolean;
};

export type ExperienceDraft = {
  section: Section;
  title: string;
  country: string;
  from: string;
  to: string;
  details: string;
};

/** As others see it, for the member too. */
export async function getPortfolio(
  memberId: string
): Promise<Portfolio | null> {
  const { data, error } = await supabase.rpc("member_portfolio", {
    p_member: memberId,
  });
  if (error) {
    throw error;
  }
  return data[0] ?? null;
}

export async function listExperiences(userId: string): Promise<Experience[]> {
  const { data, error } = await supabase
    .from("member_experiences")
    .select("*")
    .eq("member_id", userId)
    .order("from_year", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) {
    throw error;
  }
  return data;
}

const year = (text: string) => (text ? Number(text) : null);

export async function saveExperience(
  draft: ExperienceDraft,
  id?: string
): Promise<void> {
  const values = {
    section: draft.section,
    title: draft.title.trim(),
    country_code: draft.country || null,
    from_year: year(draft.from),
    to_year: year(draft.to),
    details: draft.details.trim() || null,
  };
  const table = supabase.from("member_experiences");
  const { error } = id
    ? await table.update(values).eq("id", id)
    : await table.insert(values);
  if (error) {
    throw error;
  }
}

export async function deleteExperience(id: string): Promise<void> {
  const { error } = await supabase
    .from("member_experiences")
    .delete()
    .eq("id", id);
  if (error) {
    throw error;
  }
}

export async function getVisibility(userId: string): Promise<Visibility> {
  const { data, error } = await supabase
    .from("profile_visibility")
    .select(
      "show_travel, show_work, show_volunteer, show_skills, show_logs, show_checked, in_search"
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return (
    data ??
    (Object.fromEntries(SWITCHES.map((key) => [key, false])) as Visibility)
  );
}

export async function setVisible(
  userId: string,
  key: Switch,
  shown: boolean
): Promise<void> {
  const { error } = await supabase
    .from("profile_visibility")
    .upsert({ user_id: userId, ...({ [key]: shown } as Partial<Visibility>) });
  if (error) {
    throw error;
  }
}

/** "2024–2025", "2024", or nothing. */
export const years = (from: number | null, to: number | null): string =>
  [...new Set([from, to].filter(Boolean))].join("–");
