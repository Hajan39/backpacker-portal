import L from "leaflet";
import { useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { streetMap, useButtonNames } from "@/components/maps/street-map";
import type { Point, View } from "@/services/outdoors/outdoor-places";

/** Marks one point. The two fields beside it do the same for a keyboard. */
export function SpotPicker({
  start,
  point,
  onPick,
}: {
  start: View;
  point: Point | null;
  onPick: (point: Point) => void;
}) {
  const { t } = useTranslation("outdoors");
  const holder = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const mark = useRef<L.CircleMarker>(null);
  const pick = useEffectEvent((picked: Point) => onPick(picked));
  const first = useEffectEvent(() => start);

  useEffect(() => {
    if (!holder.current) {
      return;
    }
    const created = streetMap(holder.current, first());
    created.on("click", ({ latlng }) => {
      const { lat, lng } = latlng.wrap();
      pick({ lat, lng });
    });
    map.current = created;
    return () => {
      created.remove();
      map.current = null;
      mark.current = null;
    };
  }, []);
  useButtonNames(map);

  const lat = point?.lat;
  const lng = point?.lng;
  useEffect(() => {
    const current = map.current;
    if (!current) {
      return;
    }
    mark.current?.remove();
    mark.current = null;
    if (lat === undefined || lng === undefined) {
      return;
    }
    mark.current = L.circleMarker([lat, lng], {
      className: "fill-primary stroke-white",
      fillOpacity: 1,
      radius: 11,
      weight: 3,
    }).addTo(current);
    if (!current.getBounds().contains([lat, lng])) {
      current.setView([lat, lng], Math.max(current.getZoom(), 15));
    }
  }, [lat, lng]);

  return (
    <section
      aria-label={t("spot.picker")}
      className="isolate h-72 overflow-hidden rounded-xl border"
      data-testid="spot-picker"
      ref={holder}
    />
  );
}
