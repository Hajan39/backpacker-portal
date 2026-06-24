import type { ActiveFilter } from "@/components/common/active-filters";

export type FilterDef = {
  label: string;
  value: string | string[] | undefined | null | boolean;
  onRemove: () => void;
};

/**
 * Builds an ActiveFilter[] from a list of filter definitions, skipping
 * entries where the value is falsy or empty (empty string / empty array).
 * Array values are joined with ", ".
 */
export function useActiveFilters(defs: FilterDef[]): ActiveFilter[] {
  const result: ActiveFilter[] = [];
  for (const def of defs) {
    const { label, value, onRemove } = def;
    if (value === undefined || value === null || value === false) {
      continue;
    }
    if (typeof value === "string") {
      if (!value.trim()) {
        continue;
      }
      result.push({ label, value, onRemove });
    } else if (Array.isArray(value)) {
      if (value.length === 0) {
        continue;
      }
      result.push({ label, value: value.join(", "), onRemove });
    } else {
      // boolean true
      result.push({ label, value: String(value), onRemove });
    }
  }
  return result;
}
