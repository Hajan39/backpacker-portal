import {
  Bed,
  Caravan,
  Droplet,
  House,
  type LucideIcon,
  ShowerHead,
  Tent,
  Toilet,
  Umbrella,
} from "lucide-react";
import type { OutdoorKind } from "@/types/outdoors";

export const KIND_ICONS: Record<OutdoorKind, LucideIcon> = {
  tent: Tent,
  vehicle: Caravan,
  shelter: Umbrella,
  hut: House,
  hostel: Bed,
  water: Droplet,
  shower: ShowerHead,
  toilets: Toilet,
};
