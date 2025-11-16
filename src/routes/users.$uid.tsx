import { createFileRoute } from "@tanstack/react-router";
import UserPublicProfilePage from "@/pages/user-public-profile-page";

export const Route = createFileRoute("/users/$uid")({
  component: UserPublicProfilePage,
});
