import MyApplicationsPage from "@pages/me/my-applications-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/me/applications")({
  component: MyApplicationsPage,
});
