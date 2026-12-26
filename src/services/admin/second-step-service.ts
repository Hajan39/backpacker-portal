import { supabase } from "@/settings/supabase";

export type SecondStep = {
  /** The paired app, if there is one. */
  factor: string | null;
  /** This session was confirmed with its code. */
  done: boolean;
};
export type Pairing = {
  factor: string;
  picture: string;
  key: string;
  uri: string;
};

const NAME = "Backpacker Portal";

export async function getSecondStep(): Promise<SecondStep> {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) {
    throw error;
  }
  const { data: level } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return {
    factor: data.totp[0]?.id ?? null,
    done: level?.currentLevel === "aal2",
  };
}

export async function startPairing(): Promise<Pairing> {
  const { data: known, error: unread } = await supabase.auth.mfa.listFactors();
  if (unread) {
    throw unread;
  }
  // Left from a pairing that nobody finished; its key was shown only once.
  for (const { id, status } of known.all) {
    if (status !== "verified") {
      await supabase.auth.mfa.unenroll({ factorId: id });
    }
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: NAME,
    issuer: NAME,
  });
  if (error) {
    throw error;
  }
  const { qr_code, secret, uri } = data.totp;
  return { factor: data.id, picture: qr_code, key: secret, uri };
}

export async function confirmCode(factorId: string, code: string) {
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });
  if (error) {
    throw error;
  }
}

export async function unpair(factorId: string) {
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    throw error;
  }
  // The session keeps its old level until it is renewed.
  await supabase.auth.refreshSession();
}
