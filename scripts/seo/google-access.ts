import { type FetchDeps, fetchWithRetry } from "../shared/http.ts";
import { SeoProblem } from "./store.ts";

/**
 * Access to one Google service without a stored key: GitHub vouches for this
 * workflow, Google checks who is asking and lends the rights of one service
 * account for an hour. The steps are those of google-github-actions/auth, done
 * here so that no foreign code stands next to our key of the database.
 */
export type GoogleAccess = {
  /** projects/…/locations/global/workloadIdentityPools/…/providers/… */
  provider: string;
  account: string;
  scope: string;
};

/** One request to Google. Its answer may hold anything, so only the code is kept. */
export async function askGoogle<T>(
  url: string,
  init: { token?: string; body?: unknown },
  problem: string,
  deps: FetchDeps
): Promise<T> {
  const response = await fetchWithRetry(
    url,
    {
      method: init.body === undefined ? "GET" : "POST",
      headers: {
        ...(init.token && { Authorization: `Bearer ${init.token}` }),
        ...(init.body !== undefined && { "Content-Type": "application/json" }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    },
    deps
  ).catch(() => null);
  if (!response) {
    throw new SeoProblem(`${problem}_timeout`);
  }
  if (!response.ok) {
    throw new SeoProblem(`${problem}_${response.status}`);
  }
  return (await response.json()) as T;
}

export async function googleToken(
  { provider, account, scope }: GoogleAccess,
  env: NodeJS.ProcessEnv,
  deps: FetchDeps
): Promise<string> {
  const {
    ACTIONS_ID_TOKEN_REQUEST_URL: address,
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: request,
  } = env;
  if (!(address && request)) {
    throw new SeoProblem("github_identity_missing");
  }
  const audience = `https://iam.googleapis.com/${provider}`;
  const github = await askGoogle<{ value: string }>(
    `${address}&audience=${encodeURIComponent(audience)}`,
    { token: request },
    "github_identity",
    deps
  );
  const identity = await askGoogle<{ access_token: string }>(
    "https://sts.googleapis.com/v1/token",
    {
      body: {
        audience: `//iam.googleapis.com/${provider}`,
        grantType: "urn:ietf:params:oauth:grant-type:token-exchange",
        requestedTokenType: "urn:ietf:params:oauth:token-type:access_token",
        scope: "https://www.googleapis.com/auth/cloud-platform",
        subjectTokenType: "urn:ietf:params:oauth:token-type:jwt",
        subjectToken: github.value,
      },
    },
    "google_identity",
    deps
  );
  const access = await askGoogle<{ accessToken: string }>(
    `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(account)}:generateAccessToken`,
    {
      token: identity.access_token,
      body: { scope: [scope], lifetime: "3600s" },
    },
    "google_account",
    deps
  );
  return access.accessToken;
}
