import { Link } from "@tanstack/react-router";
import { Copy, Globe, Navigation, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCopy } from "@/hooks/use-copy";
import type { MapPlace } from "@/services/outdoors/spots-service";
import type { OutdoorPlace } from "@/types/outdoors";
import { countryName } from "@/utils/country-names";
import { KIND_ICONS } from "./kinds";
import { SpotDetails } from "./spot-details";

const DIGITS = 5;
const OSM_TYPES: Record<string, string> = {
  n: "node",
  w: "way",
  r: "relation",
};
const LINK = "font-medium underline underline-offset-2";

/** Only what is known. Silence about a shower does not mean there is none. */
function Facts({ place }: { place: OutdoorPlace }) {
  const { t } = useTranslation("outdoors");
  const facts = [
    place.fee === false && t("facts.free"),
    place.fee && t("facts.paid"),
    place.water && t("facts.water"),
    place.shower && t("facts.shower"),
    place.toilets && t("facts.toilets"),
    place.vehicle && t("facts.vehicle"),
  ].filter((fact) => typeof fact === "string");
  return facts.length > 0 ? (
    <ul className="flex flex-wrap gap-2">
      {facts.map((fact) => (
        <li key={fact}>
          <Badge variant="secondary">{fact}</Badge>
        </li>
      ))}
    </ul>
  ) : null;
}

/** One place with its exact position, under the map. */
export function OutdoorPlaceCard({
  place,
  onClose,
}: {
  place: MapPlace;
  /** Without it the place is the whole page, and its heading is above. */
  onClose?: () => void;
}) {
  const { t } = useTranslation("outdoors");
  const { copied, copy } = useCopy();
  const heading = useRef<HTMLHeadingElement>(null);
  const Icon = KIND_ICONS[place.kind];
  const position = `${place.lat.toFixed(DIGITS)}, ${place.lng.toFixed(DIGITS)}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: moves with every other place
  useEffect(() => {
    if (onClose) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "nearest" });
    }
  }, [place.id]);
  return (
    <Card className="gap-3 px-4 sm:px-6" data-testid="outdoor-place">
      <div className="flex items-start gap-3">
        <Icon aria-hidden="true" className="mt-1 size-5 text-primary" />
        <div className="min-w-0 flex-1">
          <h2
            className="wrap-anywhere font-semibold text-lg outline-none"
            ref={heading}
            tabIndex={-1}
          >
            {place.spot && onClose ? (
              <Link
                className={LINK}
                params={{ spotId: place.id }}
                to="/stays/outdoors/$spotId"
              >
                {place.name}
              </Link>
            ) : (
              (onClose && place.name) || t(`kinds.${place.kind}`)
            )}
          </h2>
          {onClose && place.name && (
            <p className="text-muted-foreground text-sm">
              {t(`kinds.${place.kind}`)}
            </p>
          )}
        </div>
        {onClose && (
          <Button
            aria-label={t("close")}
            className="-mt-2 -mr-2"
            onClick={onClose}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" className="size-5" />
          </Button>
        )}
      </div>
      <Facts place={place} />
      <p className="font-medium text-foreground tabular-nums">{position}</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
            rel="noopener"
            target="_blank"
          >
            <Navigation aria-hidden="true" className="mr-2 size-4" />
            {t("navigate")}
          </a>
        </Button>
        <Button
          onClick={() => void copy(position)}
          type="button"
          variant="outline"
        >
          <Copy aria-hidden="true" className="mr-2 size-4" />
          <span aria-live="polite">{t(copied ? "copied" : "copy")}</span>
        </Button>
        {place.website && (
          <Button asChild variant="outline">
            <a
              href={place.website}
              rel="noopener noreferrer nofollow"
              target="_blank"
            >
              <Globe aria-hidden="true" className="mr-2 size-4" />
              {t("website")}
            </a>
          </Button>
        )}
      </div>
      {place.spot ? (
        <SpotDetails spot={place.spot} />
      ) : (
        <p className="text-muted-foreground text-sm">
          {t("sourceNote")}{" "}
          <a
            className={LINK}
            href={`https://www.openstreetmap.org/${OSM_TYPES[place.id[0]]}/${place.id.slice(1)}`}
            rel="noopener"
            target="_blank"
          >
            {t("source")}
          </a>
        </p>
      )}
      <p className="text-sm">
        <a className={LINK} href="#may-sleep">
          {t("mayTitle")}
        </a>
      </p>
    </Card>
  );
}

/** What the authorities themselves say about a night outside. */
const RULES: [country: string, href: string][] = [
  [
    "CZ",
    "https://eagri.cz/public/web/mze/legislativa/pravni-predpisy-mze/tematicky-prehled/100051779.html",
  ],
  [
    "FI",
    "https://www.luontoon.fi/en/activities/hiking-and-outdoor-recreation/everymans-rights",
  ],
  [
    "IS",
    "https://ust.is/english/visiting-iceland/travel-information/access-rights/",
  ],
  [
    "NO",
    "https://www.environmentagency.no/areas-of-activity/right-to-roam/camping/",
  ],
  [
    "NZ",
    "https://www.doc.govt.nz/parks-and-recreation/places-to-stay/stay-at-a-campsite/freedom-camping/",
  ],
  [
    "SE",
    "https://www.naturvardsverket.se/en/topics/the-right-of-public-access/activities-and-places/camping--tents/",
  ],
];
const SCOTLAND =
  "https://www.outdooraccess-scotland.scot/enjoying-scotlands-outdoors";

/** A mark on a map is no permission. */
export function MaySleepNote() {
  const { t, i18n } = useTranslation("outdoors");
  const rules = [
    ...RULES.map(
      ([code, href]) =>
        [countryName(code, i18n.resolvedLanguage), href] as const
    ),
    [t("scotland"), SCOTLAND] as const,
  ].sort(([a], [b]) => a.localeCompare(b, i18n.resolvedLanguage));
  return (
    <section
      className="scroll-mt-40 space-y-2 rounded-xl border border-warning-line bg-warning-soft p-4 text-sm text-warning"
      data-testid="may-sleep"
      id="may-sleep"
    >
      <h2 className="font-semibold">{t("mayTitle")}</h2>
      <p>{t("mayText")}</p>
      <p className="font-medium">{t("rules")}</p>
      <ul className="flex flex-wrap gap-x-4">
        {rules.map(([name, href]) => (
          <li key={href}>
            <a
              className={`inline-flex min-h-11 items-center ${LINK}`}
              href={href}
              rel="noopener"
              target="_blank"
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
