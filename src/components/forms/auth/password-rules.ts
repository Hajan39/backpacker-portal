/** The same rules as in Supabase: Authentication, Providers, Email. */
export const MIN_PASSWORD_LENGTH = 8;

const REQUIRED = [/[a-z]/, /[A-Z]/, /[0-9]/];

export function meetsPasswordRules(password: string): boolean {
  return (
    password.length >= MIN_PASSWORD_LENGTH &&
    REQUIRED.every((characters) => characters.test(password))
  );
}
