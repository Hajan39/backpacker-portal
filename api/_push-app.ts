/**
 * Push to the apps through Firebase Cloud Messaging, for Android and iPhones.
 * Like web push it says only that something happened: the message names a text
 * that is already in the app (scripts/build/native-texts.mjs) and the phone shows
 * it in its language. So Google and Apple learn nothing about what happened.
 */

const TIMEOUT_MS = 10_000;
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const HOUR_S = 3600;
/** A token is not used in the last minutes, when it could end on the way. */
const RESERVE_MS = 300_000;
const TITLE = "Backpacker Portal";
/** The text in the app. */
const BODY = "push_body";
/** The channel in src/app/push.ts. */
const CHANNEL = "activity";
const PEM = /-----(?:BEGIN|END) PRIVATE KEY-----|\s/g;
const PROJECT = /^[a-z0-9-]{1,64}$/;
/** The app was removed, or the token is from another Firebase project. */
const GONE = ["UNREGISTERED", "SENDER_ID_MISMATCH"];

export type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

/** The JSON file of the service account. Null: push to the apps is off. */
export function readServiceAccount(
  text = process.env.FCM_SERVICE_ACCOUNT
): ServiceAccount | null {
  if (!text) {
    return null;
  }
  try {
    const account = JSON.parse(text) as Partial<ServiceAccount>;
    if (
      PROJECT.test(account.project_id ?? "") &&
      account.client_email &&
      account.private_key
    ) {
      return account as ServiceAccount;
    }
  } catch {
    // Said below, without the value.
  }
  console.error("FCM_SERVICE_ACCOUNT is not the file of a service account");
  return null;
}

const toBase64Url = (data: Uint8Array): string =>
  btoa(String.fromCharCode(...data))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const encodeJson = (value: unknown): string =>
  toBase64Url(new TextEncoder().encode(JSON.stringify(value)));

/** Signed statement that we are the service account, for Google only. */
async function assertion(account: ServiceAccount): Promise<string> {
  const der = Uint8Array.from(
    atob(account.private_key.replace(PEM, "")),
    (char) => char.charCodeAt(0)
  );
  const key = await crypto.subtle.importKey(
    "pkcs8",
    der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${encodeJson({ alg: "RS256", typ: "JWT" })}.${encodeJson({
    iss: account.client_email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + HOUR_S,
  })}`;
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned)
  );
  return `${unsigned}.${toBase64Url(new Uint8Array(signature))}`;
}

type Access = { for: string; token: Promise<string>; until: number };
/** One for all notifications of a run, and for the next ones while it is warm. */
let access: Access | null = null;

async function askForAccess(account: ServiceAccount): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: await assertion(account),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Google HTTP ${response.status} for the push account`);
  }
  return ((await response.json()) as { access_token: string }).access_token;
}

function accessToken(account: ServiceAccount): Promise<string> {
  if (access?.for !== account.client_email || access.until < Date.now()) {
    const token = askForAccess(account);
    access = {
      for: account.client_email,
      token,
      until: Date.now() + HOUR_S * 1000 - RESERVE_MS,
    };
    token.catch((error) => {
      // The next one tries again.
      access = null;
      console.error("Push to the apps:", error);
    });
  }
  return access.token;
}

export const appMessage = (token: string) => ({
  message: {
    token,
    notification: { title: TITLE },
    android: {
      ttl: "86400s",
      notification: { body_loc_key: BODY, channel_id: CHANNEL },
    },
    apns: {
      headers: {
        "apns-expiration": String(Math.floor(Date.now() / 1000) + 24 * HOUR_S),
      },
      payload: {
        aps: { alert: { title: TITLE, "loc-key": BODY }, sound: "default" },
      },
    },
  },
});

type Refusal = {
  error?: { details?: { errorCode?: string }[] };
};

/** "gone": the app is no longer there and the token must be forgotten. */
export async function sendAppPush(
  token: string,
  account: ServiceAccount
): Promise<"sent" | "gone" | "failed"> {
  try {
    const response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await accessToken(account)}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(appMessage(token)),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (response.ok) {
      return "sent";
    }
    const { error } = (await response.json().catch(() => ({}))) as Refusal;
    const codes = error?.details?.map(({ errorCode }) => errorCode) ?? [];
    if (GONE.some((code) => codes.includes(code))) {
      return "gone";
    }
    console.warn(`Push to the apps: HTTP ${response.status}`, codes.join(" "));
    return "failed";
  } catch {
    return "failed";
  }
}
