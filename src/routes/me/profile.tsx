import { createFileRoute } from "@tanstack/react-router";
import ProfilePage from "@/pages/me/profile-page";

export const Route = createFileRoute("/me/profile")({
  component: ProfilePage,
});
