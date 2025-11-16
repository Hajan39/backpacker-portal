import { createFileRoute } from "@tanstack/react-router";
import TravelPage from "@/pages/travel/travel-page";

export const Route = createFileRoute("/travel/")({
  component: TravelPage,
});
