/**
 * Uploads the signed app to the internal testing track of Google Play, with the
 * official Play Developer API and a service account. Testers named in the Play
 * Console get it; nothing goes to review or to the public.
 *
 *   node scripts/mobile/upload-to-play.mjs path/to/app.aab
 *
 * Google takes only a draft from an app that was never published: the owner then
 * sends it to the testers in the Play Console. After that PLAY_RELEASE_STATUS can
 * be "completed", and testers get it at once.
 *
 * PLAY_SERVICE_ACCOUNT_JSON holds the file of the service account. The first
 * version has to be uploaded by hand, Google knows the app only after that.
 */
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

const PACKAGE = "com.backpackerportal.app";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/androidpublisher";
const PATH = `androidpublisher/v3/applications/${PACKAGE}/edits`;
const API = `https://androidpublisher.googleapis.com/${PATH}`;
const UPLOAD = `https://androidpublisher.googleapis.com/upload/${PATH}`;
const HOUR_S = 3600;
const TIMEOUT_MS = 300_000;

const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

/** Statement for Google that we are the service account. */
export function assertion({ client_email: iss, private_key: key }, now) {
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + HOUR_S,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(key);
  return `${unsigned}.${signature.toString("base64url")}`;
}

async function ask(url, init) {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const { pathname } = new URL(url);
    throw new Error(
      `${pathname}: HTTP ${response.status} ${body.error?.message ?? body.error ?? ""}`
    );
  }
  return body;
}

export async function upload(file, account, status) {
  const { access_token: token } = await ask(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: assertion(account, Math.floor(Date.now() / 1000)),
    }),
  });
  const post = (url, body, type = "application/json") =>
    ask(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": type },
      body,
    });
  const { id } = await post(API, "{}");
  const { versionCode } = await post(
    `${UPLOAD}/${id}/bundles?uploadType=media`,
    file,
    "application/octet-stream"
  );
  await ask(`${API}/${id}/tracks/internal`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      track: "internal",
      releases: [{ versionCodes: [String(versionCode)], status }],
    }),
  });
  await post(`${API}/${id}:commit`, undefined);
  return versionCode;
}

if (process.argv[1]?.endsWith("upload-to-play.mjs")) {
  const account = JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON);
  const version = await upload(
    readFileSync(process.argv[2]),
    account,
    process.env.PLAY_RELEASE_STATUS === "completed" ? "completed" : "draft"
  );
  console.log(`Version ${version} is in the internal testing of Google Play.`);
}
