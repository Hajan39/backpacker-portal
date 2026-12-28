import { supabase } from "@/settings/supabase";
import type {
  MailDraft,
  MailList,
  MailPreview,
  MailTemplate,
} from "./mail-types";

/** The changed texts of one language, by name. */
export type SavedTexts = Record<string, string>;

async function ask<T>(body: Record<string, unknown>): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch("/api/send-email?do=texts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const { error } = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(error ?? `HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

export const getMails = (language: string) =>
  ask<MailList>({ do: "list", language });

export const previewMail = (draft: MailDraft) =>
  ask<MailPreview>({ do: "preview", ...draft });

export const sendTrialMail = (draft: MailDraft, to: string) =>
  ask<{ ok: true }>({ do: "send", ...draft, to });

export async function getSavedTexts(language: string): Promise<SavedTexts> {
  const { data, error } = await supabase.rpc("admin_mail_texts");
  if (error) {
    throw error;
  }
  return Object.fromEntries(
    data
      .filter((row) => row.language === language)
      .map(({ name, text }) => [name, text])
  );
}

/** What differs from the saved state; null brings the usual text back. */
export function changesOf(
  usual: MailTemplate["texts"],
  saved: SavedTexts,
  draft: Record<string, string>
): Record<string, string | null> {
  return Object.fromEntries(
    Object.entries(draft).flatMap(([name, typed]) => {
      const text = typed.trim();
      const next = text === usual[name] ? null : text;
      return next === (saved[name] ?? null) ? [] : [[name, next]];
    })
  );
}

const PLACEHOLDER = /\{\{\s*([^{}]*?)\s*\}\}/g;
export const placeholdersOf = (text: string): string[] => [
  ...new Set([...text.matchAll(PLACEHOLDER)].map(([, name]) => name)),
];

/** Placeholders this text cannot fill in, so the reader would see a gap. */
export function unknownPlaceholders(
  usual: MailTemplate["texts"],
  draft: Record<string, string>
): string[] {
  return Object.entries(draft).flatMap(([name, text]) => {
    const known = placeholdersOf(usual[name]);
    return placeholdersOf(text).filter((used) => !known.includes(used));
  });
}

export async function saveTexts(
  language: string,
  changes: Record<string, string | null>,
  saved: SavedTexts
) {
  const { error } = await supabase.rpc("admin_save_mail_texts", {
    p_language: language,
    p_texts: changes,
    p_seen: Object.fromEntries(
      Object.keys(changes).map((name) => [name, saved[name] ?? null])
    ),
  });
  if (error) {
    throw error;
  }
}
