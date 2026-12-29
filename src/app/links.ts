import { APP_ID, SITE } from "@/settings/app-addresses";
import { isWebOnly } from "@/settings/platform";
import { getSafeNextPath } from "@/utils/auth-guards";

/** The way back from Google. Only this one address in our scheme means anything. */
export const GOOGLE_RETURN = `${APP_ID}://auth/callback`;
const CODE = /^[\w-]{8,200}$/;

function parse(address: string): URL | null {
  try {
    return new URL(address);
  } catch {
    return null;
  }
}

/** Whether it is really our website, not a name that only looks like it. */
const isOurs = (url: URL): boolean =>
  url.origin === SITE && !url.username && !url.password;

export type OpenedLink =
  | { kind: "page"; path: string }
  /** `code` is null when Google or the member ended it. */
  | { kind: "google"; code: string | null }
  | null;

/**
 * What to do with an address the phone gave to the app. Any app and any page can
 * send one, so only two shapes are understood. A token of an e-mail is taken only
 * from https, which the phone hands to nobody else: our own scheme can be claimed
 * by another app, and from there only the code for Google is read.
 */
export function readOpenedLink(address: string): OpenedLink {
  const url = parse(address);
  if (!url) {
    return null;
  }
  if (url.protocol === `${APP_ID}:`) {
    if (!(url.host === "auth" && url.pathname === "/callback")) {
      return null;
    }
    const code = url.searchParams.get("code");
    return { kind: "google", code: code && CODE.test(code) ? code : null };
  }
  if (!isOurs(url)) {
    return null;
  }
  const path = getSafeNextPath(url.pathname + url.search + url.hash);
  return path && !isWebOnly(path) ? { kind: "page", path } : null;
}

/** Where a link inside the app leads. Null: the phone deals with it. */
export function readTappedLink(
  href: string,
  here: string
): { page: string } | { website: string } | null {
  const url = parse(href);
  if (!(url && (url.origin === new URL(here).origin || isOurs(url)))) {
    return null;
  }
  const path = getSafeNextPath(url.pathname + url.search + url.hash);
  if (!path) {
    return null;
  }
  return isWebOnly(path) ? { website: SITE + path } : { page: path };
}
