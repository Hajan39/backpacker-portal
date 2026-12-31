import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { OutdoorMap } from "@/components/outdoors/outdoor-map";
import {
  MaySleepNote,
  OutdoorPlaceCard,
} from "@/components/outdoors/outdoor-place";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { type View, viewText } from "@/services/outdoors/outdoor-places";
import {
  getSpot,
  placeOfSpot,
  type Spot,
} from "@/services/outdoors/spots-service";
import { NOTE_WORTH_FINDING } from "@/types/outdoors";

const CLOSE = 14;
const nothing = () => undefined;

function Place({ spot }: { spot: Spot }) {
  const { t } = useTranslation("outdoors");
  const place = placeOfSpot(spot);
  const view: View = { lat: spot.lat, lng: spot.lng, zoom: CLOSE };
  return (
    <PageLayout title={spot.name}>
      <SEOHead
        description={spot.note}
        noIndex={spot.note.length < NOTE_WORTH_FINDING}
        title={spot.name}
      />
      <div className="mx-auto max-w-3xl space-y-6">
        <OutdoorPlaceCard place={place} />
        <OutdoorMap
          chosen={place.id}
          me={null}
          onChoose={nothing}
          onMove={nothing}
          places={[place]}
          target={view}
        />
        <Button asChild variant="outline">
          <Link search={{ at: viewText(view) }} to="/stays/outdoors">
            {t("spot.around")}
          </Link>
        </Button>
        <MaySleepNote />
      </div>
    </PageLayout>
  );
}

/** One place a member put on the map, at an address of its own. */
export const SpotPage: React.FC = () => {
  const { spotId } = useParams({ from: "/stays/outdoors_/$spotId" });
  const { t } = useTranslation("outdoors");
  const { currentUser, isSessionReady } = useAuth();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["spots", "one", spotId, currentUser?.id],
    queryFn: () => getSpot(spotId),
    enabled: isSessionReady,
  });
  if (data) {
    return <Place key={data.updated_at} spot={data} />;
  }
  return (
    <PageLayout title={t("title")}>
      <SEOHead description={t("subtitle")} noIndex title={t("title")} />
      {isPending && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}
      {isError && (
        <LoadFailed onRetry={() => void refetch()} text={t("loadError")} />
      )}
      {data === null && (
        <div className="space-y-4 text-center">
          <p className="text-foreground">{t("spot.missing")}</p>
          <Button asChild variant="outline">
            <Link to="/stays/outdoors">{t("title")}</Link>
          </Button>
        </div>
      )}
    </PageLayout>
  );
};
