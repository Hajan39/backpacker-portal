import { createLazyFileRoute } from "@tanstack/react-router";
import MessagesPage from "@/pages/me/messages-page";

export const Route = createLazyFileRoute("/me/messages")({
  component: MessagesPage,
});
