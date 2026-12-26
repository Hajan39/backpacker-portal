import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

/** Window event: the member has written more than the limits allow. */
export const TOO_MANY_WRITES = "too-many-writes";
/** Window event: administrators blocked the account or hid this one thing. */
export const REFUSED_BY_ADMINS = "refused-by-admins";
const BY_ADMINS = ["account_blocked", "hidden_by_moderator"];

/** Reads a copy, so whoever asked still gets the whole answer. */
async function tellAboutRefusal(response: Response) {
  const body = await response.json().catch(() => null);
  if (BY_ADMINS.includes(body?.message)) {
    window.dispatchEvent(
      new CustomEvent(REFUSED_BY_ADMINS, { detail: body.message })
    );
  }
}

// Supabase configuration
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error(
    "Missing VITE_SUPABASE_URL environment variable. Please check your .env file."
  );
}

if (!supabaseAnonKey) {
  throw new Error(
    "Missing VITE_SUPABASE_ANON_KEY environment variable. Please check your .env file."
  );
}

// Custom storage adapter pro explicitní localStorage management
const customStorage =
  typeof window !== "undefined"
    ? {
        getItem: (key: string): string | null => {
          try {
            return window.localStorage.getItem(key);
          } catch (error) {
            console.error("Error reading from localStorage:", error);
            return null;
          }
        },
        setItem: (key: string, value: string): void => {
          try {
            window.localStorage.setItem(key, value);
          } catch (error) {
            console.error("Error writing to localStorage:", error);
          }
        },
        removeItem: (key: string): void => {
          try {
            window.localStorage.removeItem(key);
          } catch (error) {
            console.error("Error removing from localStorage:", error);
          }
        },
      }
    : undefined;

// Create a single supabase client for interacting with your database
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storage: customStorage,
    storageKey: "backpacker-portal-auth",
    // Explicitně nastavit flow type pro lepší kompatibilitu
    flowType: "pkce",
  },
  global: {
    headers: {
      "X-Client-Info": "backpacker-portal",
    },
    fetch: (url, options = {}) => {
      // Add timeout to all requests (15 seconds)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15_000);

      return fetch(url, {
        ...options,
        signal: controller.signal,
      })
        .then((response) => {
          // The database refused one write too many. Told once for all forms.
          if (
            response.status === 429 &&
            String(url).includes("/rest/v1/") &&
            typeof window !== "undefined"
          ) {
            window.dispatchEvent(new Event(TOO_MANY_WRITES));
          }
          if (
            response.status === 403 &&
            String(url).includes("/rest/v1/") &&
            typeof window !== "undefined"
          ) {
            tellAboutRefusal(response.clone());
          }
          return response;
        })
        .finally(() => clearTimeout(timeoutId));
    },
  },
  db: {
    schema: "public",
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Expose Supabase client on window for debugging and testing
if (typeof window !== "undefined") {
  // biome-ignore lint/suspicious/noExplicitAny: debug utility for dev tools
  (window as any).__SUPABASE_CLIENT__ = supabase;
}

// Export types for easier use
export type { Database } from "@/types/database.types";
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
