const KEY = "google-sign-in-started";

/**
 * Google and the links in our e-mails lead to the same page with the same kind
 * of code. This tab remembers that it was sent to Google.
 */
export function noteGoogleStart(): void {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // Without storage the page only shows a less exact message.
  }
}

/** Whether this tab comes back from Google. Asking forgets it. */
export function takeGoogleStart(): boolean {
  try {
    const started = sessionStorage.getItem(KEY) === "1";
    sessionStorage.removeItem(KEY);
    return started;
  } catch {
    return false;
  }
}
