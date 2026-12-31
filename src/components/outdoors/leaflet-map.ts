import L from "leaflet";
import type { View } from "@/services/outdoors/outdoor-places";
import "leaflet/dist/leaflet.css";

export function streetMap(
  holder: HTMLElement,
  { lat, lng, zoom }: View
): L.Map {
  const map = L.map(holder, { center: [lat, lng], zoom });
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);
  return map;
}
