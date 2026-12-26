/**
 * Who is asking, for functions that act with the key of the server. A blocked
 * account is nobody here.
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

export async function memberOf(
  req: Request
): Promise<{ id: string; admin: boolean } | null> {
  const token = req.headers.get("authorization")?.match(BEARER_RE)?.[1];
  if (!token) {
    return null;
  }
  const res = await database("/auth/v1/user", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const { id, factors = [] } = res.ok
    ? ((await res.json()) as { id?: string; factors?: { status: string }[] })
    : {};
  if (!(id && UUID_RE.test(id))) {
    return null;
  }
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
