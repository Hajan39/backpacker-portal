import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  type AdPlace,
  getRunningAds,
  pickAd,
} from "@/services/ads/ads-service";
import { analyticsService } from "@/services/analytics/analytics-service";
import { AdCard } from "./ad-card";

const FRESH_MS = 600_000;

/** One advert, or nothing. The page must work the same without it. */
export function AdSlot({
  place,
  category,
  country,
}: {
  place: AdPlace;
  category?: string | null;
  country?: string | null;
}) {
  const { i18n } = useTranslation();
  const { data = [] } = useQuery({
    queryKey: ["ads"],
    queryFn: getRunningAds,
    staleTime: FRESH_MS,
    retry: false,
  });
  const ad = pickAd(data, {
    place,
    category,
    country,
    language: i18n.resolvedLanguage ?? "en",
  });
  return ad ? (
    <AdCard
      ad={ad}
      language={ad.language}
      onOpen={() =>
        // Counted only with consent, like everything in the statistics.
        analyticsService.trackEvent("ad_click", {
          item_id: ad.id,
          item_list_name: place,
        })
      }
      text={ad.text}
    />
  ) : null;
}
