import { useQuery } from "@tanstack/react-query";
import { type BoostKind, getBoostOffer } from "@/services/boost/boost-service";

const HOUR = 3_600_000;

export function useBoostOffer(kind: BoostKind = "listing", enabled = true) {
  const { data, isLoading } = useQuery({
    queryKey: ["boost-offer", kind],
    queryFn: () => getBoostOffer(kind),
    staleTime: HOUR,
    enabled,
  });
  return { offer: data ?? null, isLoading };
}
