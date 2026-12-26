import { createFileRoute } from "@tanstack/react-router";
import MessagesPage from "@/pages/admin/messages-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/messages")({
  beforeLoad: requireAdmin,
  component: MessagesPage,
});
