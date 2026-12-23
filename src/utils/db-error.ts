/**
 * The translation key for a refusal of the database: its functions and triggers
 * raise short codes such as "ride_full". Anything else is "generic".
 */
export function dbErrorKey(error: unknown, known: readonly string[]): string {
  const { code, message } = (error ?? {}) as {
    code?: string;
    message?: string;
  };
  if (code === "23505") {
    return "already";
  }
  return message && known.includes(message) ? message : "generic";
}
