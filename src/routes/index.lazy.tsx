import { createLazyFileRoute } from "@tanstack/react-router";
import Homepage from "@/pages/homepage";

export const Route = createLazyFileRoute("/")({
  component: Homepage,
});
