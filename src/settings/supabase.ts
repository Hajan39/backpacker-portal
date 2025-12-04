import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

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
const STORAGE_KEY = "backpacker-portal-auth";

const customStorage = typeof window !== "undefined" ? {
  getItem: (key: string): string | null => {
    try {
      const value = window.localStorage.getItem(key);
      if (key === STORAGE_KEY && value) {
        console.log("[Supabase Storage] getItem:", key, "EXISTS");
      }
      return value;
    } catch (error) {
      console.error("Error reading from localStorage:", error);
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      window.localStorage.setItem(key, value);
      if (key === STORAGE_KEY) {
        console.log("[Supabase Storage] setItem:", key, "SUCCESS", value.substring(0, 50) + "...");
      }
    } catch (error) {
      console.error("Error writing to localStorage:", error);
    }
  },
  removeItem: (key: string): void => {
    try {
      window.localStorage.removeItem(key);
      if (key === STORAGE_KEY) {
        console.log("[Supabase Storage] removeItem:", key);
      }
    } catch (error) {
      console.error("Error removing from localStorage:", error);
    }
  },
} : undefined;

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
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      return fetch(url, {
        ...options,
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));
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
