import { supabase } from "@/settings/supabase";
import { getRepositoryState } from "./repository-state";
import type { ServerState, SetupState } from "./setup-state";

export async function amIAdmin(id: string): Promise<boolean> {
  const { data } = await supabase
    .from("users")
    .select("role")
    .eq("id", id)
    .maybeSingle();
  return data?.role === "ADMIN";
}

async function getServerState(): Promise<ServerState> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch("/health?setup", {
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
  });
  if (!response.ok) {
    throw new Error(`The state could not be loaded: ${response.status}`);
  }
  return (await response.json()) as ServerState;
}

export async function getSetupState(): Promise<SetupState> {
  const [server, repository] = await Promise.all([
    getServerState(),
    getRepositoryState(),
  ]);
  return { ...server, ...repository };
}
