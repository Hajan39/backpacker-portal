import { STAY_BUCKET } from "@/services/photos-service";
import { deleteMyRentalPhotos } from "@/services/rentals/rental-photos";
import { supabase } from "@/settings/supabase";

/** Most uploads go to a folder named after the member. */
const FOLDERS = (userId: string) => [
  { bucket: "listings", path: userId },
  { bucket: "profiles", path: userId },
  // No folder: the storage lists only the files of whoever asks.
  { bucket: STAY_BUCKET, path: "" },
];
const PAGE = 100;

async function deleteFiles(userId: string): Promise<void> {
  for (const { bucket, path } of FOLDERS(userId)) {
    const folder = supabase.storage.from(bucket);
    for (;;) {
      const { data, error } = await folder.list(path, { limit: PAGE });
      if (error) {
        throw new Error(`Failed to list files: ${error.message}`);
      }
      if (!data.length) {
        break;
      }
      const { data: removed, error: removeError } = await folder.remove(
        data.map(({ name }) => (path ? `${path}/${name}` : name))
      );
      if (removeError || !removed?.length) {
        throw new Error(`Failed to delete files: ${removeError?.message}`);
      }
    }
  }
}

/** Everything the database keeps about the signed-in member, as JSON. */
export async function exportMyData(): Promise<Blob> {
  const { data, error } = await supabase.rpc("export_my_data");
  if (error) {
    throw new Error(`Failed to export data: ${error.message}`);
  }
  return new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
}

/** Deletes the account for good, files first: afterwards nobody may. */
export async function deleteMyAccount(userId: string): Promise<void> {
  // First, because it refuses while something is lent.
  await deleteMyRentalPhotos(userId);
  await deleteFiles(userId);
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    throw new Error(`Failed to delete the account: ${error.message}`);
  }
  // The session belongs to nobody now; only forget it in this browser.
  await supabase.auth.signOut({ scope: "local" });
}

export type AccountBlock = { reason: string; until: string | null };

/** Null for everybody whose account is not blocked now. */
export async function getMyBlock(userId: string): Promise<AccountBlock | null> {
  const { data, error } = await supabase
    .from("account_blocks")
    .select("reason, until")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data && (!data.until || Date.parse(data.until) > Date.now())
    ? data
    : null;
}
