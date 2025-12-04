import { createLazyFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import MessagesPage from "@/pages/me/messages-page";

const messagesSearchSchema = z.object({
  convId: z.string().optional(),
});

export const Route = createLazyFileRoute("/me/messages")({
  component: MessagesPage,
  validateSearch: messagesSearchSchema,
});
