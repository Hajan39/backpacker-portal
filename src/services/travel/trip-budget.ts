import { z } from "zod";
import { check } from "@/services/travel/trip-service";
import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";

export const SPLITS = ["equal", "own", "agreed"] as const;

export type StoredBudget = Tables<"travel_plan_budgets">;
/** What people read; the rest is about saving it. */
export type TripBudget = Omit<
  StoredBudget,
  "plan_id" | "in_links" | "updated_at"
>;

/** As typed: "49,90" and "1 200" are fine, nothing is no amount. */
export const amount = z
  .string()
  .transform((text) => text.replace(/\s/g, "").replace(",", "."))
  .pipe(z.union([z.literal(""), z.string().regex(/^\d{1,9}(\.\d{1,2})?$/)]))
  .transform((text) => (text === "" ? null : Number(text)));

export const budgetForm = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/),
  split: z.enum(SPLITS),
  total: amount,
  per_person: amount,
  shared_costs: z.string().max(1000),
  own_costs: z.string().max(1000),
  deposit: amount,
  deposit_due: z.string(),
  settling: z.string().max(1000),
  note: z.string().max(1000),
  in_links: z.boolean(),
});
export type BudgetForm = z.input<typeof budgetForm>;

export const toBudgetForm = (
  budget: StoredBudget | null,
  currency: string
): BudgetForm => ({
  currency: budget?.currency ?? currency,
  split: SPLITS.find((split) => split === budget?.split) ?? "equal",
  total: budget?.total?.toString() ?? "",
  per_person: budget?.per_person?.toString() ?? "",
  shared_costs: budget?.shared_costs ?? "",
  own_costs: budget?.own_costs ?? "",
  deposit: budget?.deposit?.toString() ?? "",
  deposit_due: budget?.deposit_due ?? "",
  settling: budget?.settling ?? "",
  note: budget?.note ?? "",
  in_links: budget?.in_links ?? false,
});

export async function planBudget(planId: string): Promise<StoredBudget | null> {
  const { data, error } = await supabase
    .from("travel_plan_budgets")
    .select("*")
    .eq("plan_id", planId)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data;
}

/** `seen` is the budget the owner started from. An empty one is deleted. */
export async function savePlanBudget(
  planId: string,
  seen: StoredBudget | null,
  form: BudgetForm
): Promise<void> {
  const budget = budgetForm.parse(form);
  check(
    await supabase.rpc("save_plan_budget", {
      p_plan: planId,
      p_seen: seen?.updated_at ?? null,
      p_currency: budget.currency,
      p_split: budget.split,
      p_total: budget.total,
      p_per_person: budget.per_person,
      p_shared_costs: budget.shared_costs,
      p_own_costs: budget.own_costs,
      p_deposit: budget.deposit,
      p_deposit_due: budget.deposit_due || null,
      p_settling: budget.settling,
      p_note: budget.note,
      p_in_links: budget.in_links,
    })
  );
}
