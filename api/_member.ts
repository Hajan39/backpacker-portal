/**
 * Who is asking, for functions that act with the key of the server. This is the
 * only place that reads the token of a caller.
 *
 *   memberOf   a member who may act; a blocked account is nobody
 *   signedIn   whoever is signed in, blocked or not
 *   tokenOf    the token itself, to ask the database as the caller
 */
const TIMEOUT_MS = 15_000;
const BEARER_RE = /^Bearer\s+(\S+)$/i;
export const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function database(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

export async function rows<T>(path: string): Promise<T[]> {
  const res = await database(`/rest/v1/${path}`);
  if (!res.ok) {
    throw new Error(`Database: it returned ${res.status}`);
  }
  return (await res.json()) as T[];
}

/** Read only after the sign-in server accepted the token. */
function levelOf(token: string): unknown {
  try {
    return JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8")
    ).aal;
  } catch {
    return null;
  }
}

export const tokenOf = (req: Request): string | null =>
  req.headers.get("authorization")?.match(BEARER_RE)?.[1] ?? null;

/** Only where a blocked account has to get through, as when it writes to us. */
export async function signedIn(req: Request) {
  const token = tokenOf(req);
  if (!token) {
    return null;
  }
  const res = await database("/auth/v1/user", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const { id, factors = [] } = res.ok
    ? ((await res.json()) as { id?: string; factors?: { status: string }[] })
    : {};
  return id && UUID_RE.test(id) ? { id, token, factors } : null;
}

export async function memberOf(
  req: Request
): Promise<{ id: string; admin: boolean } | null> {
  const caller = await signedIn(req);
  if (!caller) {
    return null;
  }
  const { id, token, factors } = caller;
  const [[user], blocks] = await Promise.all([
    rows<{ role: string }>(`users?id=eq.${id}&deleted_at=is.null&select=role`),
    // The key of the server passes the rules of the database, so ask here.
    rows<{ until: string | null }>(
      `account_blocks?user_id=eq.${id}&select=until`
    ),
  ]);
  const blocked = blocks.some(
    ({ until }) => !until || Date.parse(until) > Date.now()
  );
  // As is_admin in the database: a paired app has to have confirmed this session.
  const secondStep =
    levelOf(token) === "aal2" ||
    !factors.some(({ status }) => status === "verified");
  return user && !blocked
    ? { id, admin: user.role === "ADMIN" && secondStep }
    : null;
}
