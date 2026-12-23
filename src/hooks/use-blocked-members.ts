import { useAuth } from "@contexts/auth/auth-context";
import { useQuery } from "@tanstack/react-query";
import { getBlockedMembers } from "@/services/user/blocking-service";

/** The members the signed-in member has blocked. */
export function useBlockedMembers() {
  const { currentUser, isSessionReady } = useAuth();
  const { data = [] } = useQuery({
    queryKey: ["blocked-members", currentUser?.id],
    queryFn: getBlockedMembers,
    enabled: isSessionReady && Boolean(currentUser),
  });
  return data;
}
