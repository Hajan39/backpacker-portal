import L from "leaflet";
import { useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import "leaflet/dist/leaflet.css";
import {
  type Box,
  type Point,
  SLEEP_KINDS,
  type View,
} from "@/services/outdoors/outdoor-places";
import type { OutdoorKind, OutdoorPlace } from "@/types/outdoors";
import { KIND_ICONS } from "./kinds";

const PIN = 32;
const PIN_CLASS =
  "flex size-8 items-center justify-center rounded-full border-2 border-white shadow-lg [&_svg]:size-4";
const LOOKS = {
  sleep: "bg-primary text-primary-foreground",
  other: "bg-card text-foreground",
  chosen: "bg-accent text-white",
};
const lookOf = (kind: OutdoorKind) =>
  LOOKS[SLEEP_KINDS.some((known) => known === kind) ? "sleep" : "other"];

type Props = {
  /** Where to go. A new object moves the map, also to the same place. */
  target: View;
  places: OutdoorPlace[];
  chosen?: string;
  me: Point | null;
  onChoose: (place: OutdoorPlace) => void;
  onMove: (view: View, box: Box) => void;
};

export function OutdoorMap({
  target,
  places,
  chosen,
  me,
  onChoose,
  onMove,
}: Props) {
  const { t } = useTranslation("outdoors");
  const holder = useRef<HTMLDivElement>(null);
  // Leaflet draws outside of React, so it copies the icons drawn here.
  const icons = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const pins = useRef<L.LayerGroup>(null);

  const moved = useEffectEvent((current: L.Map) => {
    const { lat, lng } = current.getCenter();
    const bounds = current.getBounds();
    onMove(
      { lat, lng, zoom: current.getZoom() },
      {
        south: bounds.getSouth(),
        west: bounds.getWest(),
        north: bounds.getNorth(),
        east: bounds.getEast(),
      }
    );
  });
  const choose = useEffectEvent((place: OutdoorPlace) => onChoose(place));
  const first = useEffectEvent(() => target);

  useEffect(() => {
    if (!holder.current) {
      return;
    }
    const { lat, lng, zoom } = first();
    const created = L.map(holder.current, { center: [lat, lng], zoom });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(created);
    pins.current = L.layerGroup().addTo(created);
    map.current = created;
    created.on("moveend", () => moved(created));
    moved(created);
    return () => {
      created.remove();
      map.current = null;
      pins.current = null;
    };
  }, []);

  useEffect(() => {
    map.current?.setView([target.lat, target.lng], target.zoom);
  }, [target]);

  useEffect(() => {
    const layer = pins.current;
    if (!layer) {
      return;
    }
    layer.clearLayers();
    for (const place of places) {
      const look = place.id === chosen ? LOOKS.chosen : lookOf(place.kind);
      const icon = icons.current?.querySelector(`[data-kind=${place.kind}]`);
      L.marker([place.lat, place.lng], {
        icon: L.divIcon({
          className: "",
          html: `<div class="${PIN_CLASS} ${look}">${icon?.innerHTML ?? ""}</div>`,
          iconSize: [PIN, PIN],
        }),
        // The list under the map has the same places for a keyboard.
        keyboard: false,
        zIndexOffset: place.id === chosen ? 1000 : 0,
      })
        .on("click", () => choose(place))
        .addTo(layer);
    }
    if (me) {
      L.circleMarker([me.lat, me.lng], {
        className: "fill-success stroke-white",
        fillOpacity: 1,
        interactive: false,
        radius: 8,
        weight: 3,
      }).addTo(layer);
    }
  }, [places, chosen, me]);

  return (
    <>
      <div className="hidden" ref={icons}>
        {Object.entries(KIND_ICONS).map(([kind, Icon]) => (
          <span data-kind={kind} key={kind}>
            <Icon aria-hidden="true" />
          </span>
        ))}
      </div>
      <section
        aria-label={t("map")}
        className="isolate h-96 overflow-hidden rounded-xl border lg:h-128"
        data-testid="outdoor-map"
        ref={holder}
      />
    </>
  );
}
