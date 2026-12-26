import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth/auth-context";
import { getPromotionCredits } from "@/services/referrals/promotion-credits";

const FRESH_MS = 60_000;

export function usePromotionCredits(enabled = true) {
  const { currentUser } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["promotion-credits", currentUser?.id],
    queryFn: getPromotionCredits,
    staleTime: FRESH_MS,
    enabled: enabled && Boolean(currentUser),
  });
  return { credits: data ?? [], isLoading };
}
