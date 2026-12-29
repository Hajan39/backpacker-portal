import { useQuery } from "@tanstack/react-query";
import { getBoostOffer } from "@/services/boost/boost-service";
import { hasPaidPromotion } from "@/settings/platform";

const HOUR = 3_600_000;

export function useBoostOffer(enabled = true) {
  const { data, isLoading } = useQuery({
    queryKey: ["boost-offer"],
    queryFn: getBoostOffer,
    staleTime: HOUR,
    enabled: enabled && hasPaidPromotion,
  });
  return { offer: data ?? null, isLoading };
}
