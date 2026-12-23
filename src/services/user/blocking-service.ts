import { supabase } from "@/settings/supabase";

export type BlockedMember = { id: string; name: string };

export async function getBlockedMembers(): Promise<BlockedMember[]> {
  const { data, error } = await supabase.rpc("my_blocked_members");
  if (error) {
    throw new Error(`Failed to load blocked members: ${error.message}`);
  }
  return data;
}

export async function setBlocked(
  userId: string,
  memberId: string,
  blocked: boolean
): Promise<void> {
  const table = supabase.from("member_blocks");
  const { error } = blocked
    ? await table.insert({ blocker_id: userId, blocked_id: memberId })
    : await table.delete().eq("blocker_id", userId).eq("blocked_id", memberId);
  if (error) {
    throw new Error(`Failed to change the block: ${error.message}`);
  }
}
