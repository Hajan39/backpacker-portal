import type { TFunction } from "i18next";
import L from "leaflet";
import { type RefObject, useEffect } from "react";
import { useTranslation } from "react-i18next";
import "leaflet/dist/leaflet.css";

export const TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILES_CREDIT =
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const MAX_ZOOM = 19;

const wantsLessMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Leaflet moves maps by itself, so the rule in index.css does not reach it. */
export const motionOptions = (): L.MapOptions =>
  wantsLessMotion()
    ? {
        fadeAnimation: false,
        inertia: false,
        markerZoomAnimation: false,
        zoomAnimation: false,
      }
    : {};

/** What all maps have in common, once they exist. */
export function prepareMap(map: L.Map): void {
  // Popups open upwards, so the buttons are out of their way at the bottom.
  map.zoomControl?.setPosition("bottomleft");
  if (wantsLessMotion()) {
    const pan = map.panBy.bind(map);
    map.panBy = (offset, options) =>
      pan(offset, { ...options, animate: false });
  }
}

export function streetMap(
  holder: HTMLElement,
  { lat, lng, zoom }: { lat: number; lng: number; zoom: number }
): L.Map {
  const map = L.map(holder, { center: [lat, lng], zoom, ...motionOptions() });
  L.tileLayer(TILES, { attribution: TILES_CREDIT, maxZoom: MAX_ZOOM }).addTo(
    map
  );
  prepareMap(map);
  return map;
}

/** Leaflet names its buttons in English only. Returns how to stop. */
export function nameButtons(map: L.Map, t: TFunction): () => void {
  const name = (selector: string, text: string) => {
    const button = map.getContainer().querySelector(selector);
    button?.setAttribute("aria-label", text);
    button?.setAttribute("title", text);
  };
  const nameClose = () =>
    name(".leaflet-popup-close-button", t("translation:ui.sheet.close"));
  name(".leaflet-control-zoom-in", t("translation:maps.zoomIn"));
  name(".leaflet-control-zoom-out", t("translation:maps.zoomOut"));
  nameClose();
  map.on("popupopen", nameClose);
  return () => {
    map.off("popupopen", nameClose);
  };
}

/** Comes after the effect that makes the map. */
export function useButtonNames(map: RefObject<L.Map | null>): void {
  const { t } = useTranslation();
  useEffect(
    () => (map.current ? nameButtons(map.current, t) : undefined),
    [map, t]
  );
}
