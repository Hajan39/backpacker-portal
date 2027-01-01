import { createFileRoute } from "@tanstack/react-router";
import AuthCallbackPage from "@/pages/auth/auth-callback-page";

export const Route = createFileRoute("/auth/google")({
  component: AuthCallbackPage,
});
