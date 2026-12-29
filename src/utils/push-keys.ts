export type PushKeys = { publicKey: string; privateKey: string };

const toBase64Url = (data: ArrayBuffer): string =>
  btoa(String.fromCharCode(...new Uint8Array(data)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

/** A new VAPID pair, in the form `web-push generate-vapid-keys` gives. */
export async function createPushKeys(): Promise<PushKeys> {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );
  const [point, { d }] = await Promise.all([
    crypto.subtle.exportKey("raw", pair.publicKey),
    crypto.subtle.exportKey("jwk", pair.privateKey),
  ]);
  if (!d) {
    throw new Error("The browser did not give the private key");
  }
  return { publicKey: toBase64Url(point), privateKey: d };
}

/** Whether a subscription was made with this public key. */
export const isMadeWith = (made: ArrayBuffer, publicKey: string): boolean =>
  toBase64Url(made) === publicKey.replaceAll("=", "");
