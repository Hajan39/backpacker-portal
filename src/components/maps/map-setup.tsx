import L from "leaflet";
import { useEffect, useEffectEvent } from "react";
import { useTranslation } from "react-i18next";
import { TileLayer, useMap } from "react-leaflet";
import { nameButtons, prepareMap, TILES, TILES_CREDIT } from "./street-map";

const ONE_PLACE_ZOOM = 10;

/** The streets under a map of react-leaflet, and a view of all its points. */
export function MapSetup({ points }: { points: [number, number][] }) {
  const map = useMap();
  const { t } = useTranslation();
  // Only other points move the map, or it would jump back under the finger.
  const where = points.join(";");
  const show = useEffectEvent(() => {
    if (points.length === 1) {
      map.setView(points[0], ONE_PLACE_ZOOM);
    } else if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points), { padding: [20, 20] });
    }
  });

  useEffect(() => prepareMap(map), [map]);
  useEffect(() => nameButtons(map, t), [map, t]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the points as text say when they changed
  useEffect(() => show(), [where]);

  return <TileLayer attribution={TILES_CREDIT} url={TILES} />;
}
