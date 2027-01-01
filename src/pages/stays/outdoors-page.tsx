import { useQueries } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Droplet } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { LoadFailed } from "@/components/common/load-failed";
import { PageLayout } from "@/components/common/page-layout";
import { KIND_ICONS } from "@/components/outdoors/kinds";
import { OutdoorMap } from "@/components/outdoors/outdoor-map";
import {
  MaySleepNote,
  OutdoorPlaceCard,
} from "@/components/outdoors/outdoor-place";
import { OutdoorSearch } from "@/components/outdoors/outdoor-search";
import { StaySwitch } from "@/components/outdoors/stay-switch";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  type Box,
  choosePlaces,
  distanceKm,
  type Point,
  pinsFor,
  placesIn,
  SLEEP_KINDS,
  type SleepKind,
  START,
  squaresIn,
  type View,
  viewFrom,
  viewText,
} from "@/services/outdoors/outdoor-places";
import {
  type MapPlace,
  placeOfSpot,
  spotsIn,
} from "@/services/outdoors/spots-service";

export type OutdoorSearchParams = {
  at?: string;
  kinds?: SleepKind[];
  water?: boolean;
};

const TOWN_ZOOM = 12;
/** More pins than these slow a phone down. */
const MOST_PINS = 300;
const LISTED = 8;

function useOutdoorPlaces(box: Box | null, water: boolean) {
  const sleep = box && squaresIn(box, "sleep");
  const more = box && water ? squaresIn(box, "water") : [];
  const results = useQueries({
    queries: [...(sleep ?? []), ...(more ?? [])].map((square) => ({
      queryKey: ["outdoors", square],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        placesIn(square, signal),
      staleTime: Number.POSITIVE_INFINITY,
      retry: 1,
    })),
  });
  // Only a help beside the rest: when they do not come, nothing is said.
  const members = useQueries({
    queries: (sleep ?? []).map(({ lat, lng }) => ({
      queryKey: ["spots", "square", lat, lng],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        spotsIn(
          { south: lat, west: lng, north: lat + 1, east: lng + 1 },
          signal
        ),
    })),
  });
  const spots = members
    .flatMap(({ data }) => data ?? [])
    .filter(({ kind }) => water || kind !== "water");
  return {
    places: [
      ...results.flatMap(({ data }): MapPlace[] => data?.places ?? []),
      ...spots.map(placeOfSpot),
    ],
    tooFar: box !== null && !sleep,
    waterTooFar: !more,
    cut: results.some(({ data }) => data?.more),
    pending: results.some(({ isPending }) => isPending),
    failed: results.some(({ isError }) => isError),
    retry: () => {
      for (const { isError, refetch } of results) {
        if (isError) {
          void refetch();
        }
      }
    },
  };
}

function KindFilter({
  kinds,
  water,
  onKinds,
  onWater,
}: {
  kinds: SleepKind[];
  water: boolean;
  onKinds: (kinds: SleepKind[]) => void;
  onWater: (water: boolean) => void;
}) {
  const { t } = useTranslation("outdoors");
  const toggles = [
    ...SLEEP_KINDS.map((kind) => ({
      id: kind,
      Icon: KIND_ICONS[kind],
      // Short, three stand side by side on a phone.
      label: t(
        kind === "tent" || kind === "vehicle"
          ? `filters.${kind}`
          : `kinds.${kind}`
      ),
      on: kinds.includes(kind),
      change: () =>
        onKinds(
          kinds.includes(kind)
            ? kinds.filter((other) => other !== kind)
            : [...kinds, kind]
        ),
    })),
    {
      id: "water",
      Icon: Droplet,
      label: t("water"),
      on: water,
      change: () => onWater(!water),
    },
  ];
  return (
    <ul className="mb-3 grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
      {toggles.map(({ id, Icon, label, on, change }) => (
        <li key={id}>
          <Button
            aria-pressed={on}
            className="h-auto w-full gap-1 whitespace-normal px-1 leading-tight max-sm:flex-col max-sm:gap-0.5 max-sm:py-1 max-sm:text-xs sm:gap-1.5 sm:px-3"
            onClick={change}
            type="button"
            variant={on ? "default" : "outline"}
          >
            <Icon aria-hidden="true" className="size-4" />
            <span className="min-w-0">{label}</span>
          </Button>
        </li>
      ))}
    </ul>
  );
}

function NearestList({
  places,
  from,
  onChoose,
}: {
  places: MapPlace[];
  from: Point;
  onChoose: (place: MapPlace) => void;
}) {
  const { t, i18n } = useTranslation("outdoors");
  const far = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: "unit",
    unit: "kilometer",
    maximumFractionDigits: 1,
  });
  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-foreground text-xl">{t("nearest")}</h2>
      <ul
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
        data-testid="outdoor-nearest"
      >
        {places.slice(0, LISTED).map((place) => {
          const Icon = KIND_ICONS[place.kind];
          return (
            <li key={place.id}>
              <Card
                className={cn(
                  "h-full flex-row items-center gap-3 px-4 py-3 sm:py-3",
                  clickableCardClass
                )}
              >
                <Icon aria-hidden="true" className="size-5 text-primary" />
                <div className="min-w-0 flex-1">
                  <Button
                    className={cn(
                      "wrap-anywhere h-auto min-h-0 justify-start whitespace-normal p-0 text-left text-foreground",
                      cardLinkClass
                    )}
                    onClick={() => onChoose(place)}
                    type="button"
                    variant="link"
                  >
                    {place.name ?? t(`kinds.${place.kind}`)}
                  </Button>
                  <p className="text-muted-foreground text-sm">
                    {place.name && `${t(`kinds.${place.kind}`)} · `}
                    {far.format(distanceKm(from, place))}
                  </p>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OutdoorsMap() {
  const { t } = useTranslation("outdoors");
  const search: OutdoorSearchParams = useSearch({ from: "/stays/outdoors" });
  const navigate = useNavigate({ from: "/stays/outdoors" });
  const { kinds = [], water = false } = search;
  const [target, setTarget] = useState<View>(
    () => viewFrom(search.at) ?? START
  );
  const [box, setBox] = useState<Box | null>(null);
  const [centre, setCentre] = useState<View>(target);
  const [me, setMe] = useState<Point | null>(null);
  const [chosen, setChosen] = useState<MapPlace | null>(null);
  const found = useOutdoorPlaces(box, water);
  const near = me ?? centre;
  const shown =
    box && !found.tooFar
      ? choosePlaces(found.places, { box, kinds, near })
      : [];
  const pins = pinsFor(shown, centre.zoom, chosen?.id).slice(0, MOST_PINS);

  const change = (patch: OutdoorSearchParams) =>
    navigate({
      search: (previous: OutdoorSearchParams) => ({ ...previous, ...patch }),
      replace: true,
      resetScroll: false,
    });
  const moved = (view: View, seen: Box) => {
    setBox(seen);
    setCentre(view);
    // Nobody shares or comes back to the picture the page starts with.
    if (viewText(view) !== viewText(START)) {
      void change({ at: viewText(view) });
    }
  };
  const status =
    (found.tooFar && t("zoom")) ||
    (found.pending && t("loading")) ||
    (found.waterTooFar && t("zoomWater")) ||
    ((shown.length > pins.length || found.cut) && t("notAll")) ||
    (box && !found.failed && shown.length === 0 && t("empty"));

  return (
    <>
      <OutdoorSearch
        onMe={(point) => {
          setMe(point);
          setTarget({ ...point, zoom: TOWN_ZOOM });
        }}
        onTown={(point) => {
          setMe(null);
          setTarget({ ...point, zoom: TOWN_ZOOM });
        }}
      />
      <KindFilter
        kinds={kinds}
        onKinds={(next) =>
          change({ kinds: next.length > 0 ? next : undefined })
        }
        onWater={(on) => change({ water: on || undefined })}
        water={water}
      />
      <OutdoorMap
        chosen={chosen?.id}
        me={me}
        onChoose={setChosen}
        onMove={moved}
        places={pins}
        target={target}
      />
      <p
        className="min-h-6 py-2 text-muted-foreground text-sm"
        data-testid="outdoor-status"
        role="status"
      >
        {status}
      </p>
      <div className="space-y-6">
        {found.failed && (
          <LoadFailed onRetry={found.retry} text={t("loadError")} />
        )}
        {chosen && (
          <OutdoorPlaceCard onClose={() => setChosen(null)} place={chosen} />
        )}
        {shown.length > 0 && (
          <NearestList from={near} onChoose={setChosen} places={shown} />
        )}
        <MaySleepNote />
      </div>
    </>
  );
}

export const OutdoorsPage: React.FC = () => {
  const { t } = useTranslation("outdoors");
  const search: OutdoorSearchParams = useSearch({ from: "/stays/outdoors" });
  return (
    <PageLayout
      action={
        <Button asChild>
          <Link search={{ at: search.at }} to="/stays/spot">
            {t("spot.add")}
          </Link>
        </Button>
      }
      title={t("title")}
      useHeroMode={true}
    >
      <SEOHead
        description={t("subtitle")}
        noIndex={Object.keys(search).length > 0}
        title={t("title")}
      />
      <StaySwitch />
      <p className="mb-4 max-w-2xl text-foreground">{t("subtitle")}</p>
      <OutdoorsMap />
    </PageLayout>
  );
};
