import { createFileRoute } from "@tanstack/react-router";
import MyApplicationsPage from "@pages/me/my-applications-page";

export const Route = createFileRoute("/me/applications")({
  component: MyApplicationsPage,
});
