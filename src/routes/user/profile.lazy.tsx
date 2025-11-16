import { createLazyFileRoute } from "@tanstack/react-router";
import ProfilePage from "@/pages/user/profile-page";

export const Route = createLazyFileRoute("/user/profile")({
  component: ProfilePage,
});
