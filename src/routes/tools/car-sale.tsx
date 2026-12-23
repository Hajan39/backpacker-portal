import { createFileRoute } from "@tanstack/react-router";
import { readPrefill } from "@/components/car-sale/contract";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/tools/car-sale")({
  beforeLoad: () => requireFeature("carsale"),
  validateSearch: readPrefill,
});
