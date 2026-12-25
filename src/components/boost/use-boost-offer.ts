import { useQuery } from "@tanstack/react-query";
import { getBoostOffer } from "@/services/boost/boost-service";

const HOUR = 3_600_000;

export function useBoostOffer(enabled = true) {
  const { data, isLoading } = useQuery({
    queryKey: ["boost-offer"],
    queryFn: getBoostOffer,
    staleTime: HOUR,
    enabled,
  });
  return { offer: data ?? null, isLoading };
}
