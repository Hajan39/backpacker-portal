import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";

type TableName = keyof Database["public"]["Tables"];

/** No such row, or an address that cannot be the id of one. */
export const isNoRow = (error: unknown): boolean => {
  const { code } = (error ?? {}) as { code?: string };
  return code === "PGRST116" || code === "22P02";
};

/** The database does not let this member do it. */
export const isRefused = (error: unknown): boolean =>
  (error as { code?: string } | undefined)?.code === "42501";

/**
 * fetchOne: fetch a single row by id, returns null if not found (PGRST116)
 */
export async function fetchOne<T>(
  table: TableName,
  id: string,
  select = "*"
): Promise<T | null> {
  const { data, error } = await supabase
    .from(table)
    .select(select)
    .eq("id" as never, id)
    .single();

  if (error) {
    if (isNoRow(error)) {
      return null;
    }
    throw new Error(`Failed to fetch ${table}: ${error.message}`);
  }

  return data as T;
}

/**
 * pickDefined: strip undefined values from a partial object (for .update() calls)
 */
export function pickDefined<T extends Record<string, unknown>>(
  obj: Partial<T>
): Partial<T> {
  const result: Partial<T> = {};
  for (const key of Object.keys(obj) as Array<keyof T>) {
    if (obj[key] !== undefined) {
      result[key] = obj[key];
    }
  }
  return result;
}

/**
 * handleNetworkError: rethrow TypeError "Failed to fetch" with better message
 */
export function handleNetworkError(operation: string, error: unknown): never {
  if (error instanceof TypeError && error.message.includes("Failed to fetch")) {
    throw new Error(
      `${operation}: Network error. Please check your internet connection and Supabase configuration.`
    );
  }
  throw error;
}
