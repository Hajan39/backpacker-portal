/**
 * Web push without a message body (RFC 8030 + VAPID, RFC 8292). The browser
 * is only told that something happened; the service worker shows a generic
 * text. So nothing about the member reaches the browser vendor, and no
 * payload encryption is needed.
 */

const TIMEOUT_MS = 10_000;
const TOKEN_LIFETIME_S = 12 * 3600;
const PUSH_HOST =
  /^(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;

export type Vapid = { publicKey: string; privateKey: string; subject: string };

function toBase64Url(data: Uint8Array): string {
  return btoa(String.fromCharCode(...data))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function fromBase64Url(text: string): Uint8Array {
  const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

const encodeJson = (value: unknown): string =>
  toBase64Url(new TextEncoder().encode(JSON.stringify(value)));

const CURVE = { name: "ECDSA", namedCurve: "P-256" };
const SIGNATURE = { name: "ECDSA", hash: "SHA-256" };

function signingKey(publicKey: string, privateKey: string) {
  const point = fromBase64Url(publicKey);
  return crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      d: privateKey,
      x: toBase64Url(point.slice(1, 33)),
      y: toBase64Url(point.slice(33, 65)),
    },
    CURVE,
    false,
    ["sign"]
  );
}

/** Whether both keys are set and belong together. */
export async function isPair(
  publicKey: string | undefined,
  privateKey: string | undefined
): Promise<boolean> {
  if (!(publicKey && privateKey)) {
    return false;
  }
  try {
    const text = new TextEncoder().encode("test");
    const signed = await crypto.subtle.sign(
      SIGNATURE,
      await signingKey(publicKey, privateKey),
      text
    );
    const point = new Uint8Array(fromBase64Url(publicKey));
    const reader = await crypto.subtle.importKey("raw", point, CURVE, false, [
      "verify",
    ]);
    return await crypto.subtle.verify(SIGNATURE, reader, signed, text);
  } catch {
    return false;
  }
}

/** Signed statement of who is sending, valid for one push service. */
export async function vapidHeader(
  endpoint: string,
  vapid: Vapid,
  now = Date.now()
): Promise<string> {
  const key = await signingKey(vapid.publicKey, vapid.privateKey);
  const unsigned = `${encodeJson({ typ: "JWT", alg: "ES256" })}.${encodeJson({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + TOKEN_LIFETIME_S,
    sub: vapid.subject,
  })}`;
  const signature = await crypto.subtle.sign(
    SIGNATURE,
    key,
    new TextEncoder().encode(unsigned)
  );
  return `vapid t=${unsigned}.${toBase64Url(new Uint8Array(signature))}, k=${vapid.publicKey}`;
}

/** "gone" means the browser withdrew its consent and must be forgotten. */
export async function sendPush(
  endpoint: string,
  vapid: Vapid
): Promise<"sent" | "gone" | "failed"> {
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || !PUSH_HOST.test(url.hostname)) {
    return "gone";
  }
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: await vapidHeader(endpoint, vapid),
        TTL: "86400",
        Urgency: "normal",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 404 || response.status === 410) {
      return "gone";
    }
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
