import { createLazyFileRoute } from "@tanstack/react-router";
import MyTravelLogsPage from "@/pages/user/my-travel-logs-page";

export const Route = createLazyFileRoute("/user/travel-logs")({
  component: MyTravelLogsPage,
});
