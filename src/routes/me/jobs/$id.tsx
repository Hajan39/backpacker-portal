import { createFileRoute } from "@tanstack/react-router";
import EditJobPage from "@/pages/me/edit-job-page";

export const Route = createFileRoute("/me/jobs/$id")({
  component: EditJobPage,
});
