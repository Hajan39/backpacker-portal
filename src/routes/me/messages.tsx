import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireAuth } from "@/utils/auth-guards";

const messagesSearchSchema = z.object({
  convId: z.string().optional(),
});

export const Route = createFileRoute("/me/messages")({
  beforeLoad: requireAuth,
  validateSearch: messagesSearchSchema,
});
