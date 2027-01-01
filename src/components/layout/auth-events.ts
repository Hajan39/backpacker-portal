/** Lets components outside the header open the sign-in dialog. */
export const OPEN_AUTH_EVENT = "auth:open";

/** Survives the OAuth round trip; holds only an in-app path. */
export const AUTH_NEXT_STORAGE_KEY = "auth-next-path";

export type AuthMode = "login" | "register" | "forgot-password" | "code";

export type OpenAuthDetail = {
  mode?: AuthMode;
  /** In-app path to visit after a successful sign-in. */
  next?: string;
};

export function requestAuth(detail: OpenAuthDetail = {}): void {
  window.dispatchEvent(new CustomEvent(OPEN_AUTH_EVENT, { detail }));
}

export function storeAuthNext(next: string | null): void {
  try {
    if (next) {
      sessionStorage.setItem(AUTH_NEXT_STORAGE_KEY, next);
    } else {
      sessionStorage.removeItem(AUTH_NEXT_STORAGE_KEY);
    }
  } catch {
    // Storage blocked: the visitor lands on the home page after OAuth.
  }
}

export function readAuthNext(): string | null {
  try {
    return sessionStorage.getItem(AUTH_NEXT_STORAGE_KEY);
  } catch {
    return null;
  }
}
