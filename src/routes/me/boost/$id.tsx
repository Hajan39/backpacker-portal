import { createFileRoute } from "@tanstack/react-router";
import BoostPage from "@/pages/me/boost-page";
import { requireAuth } from "@/utils/auth-guards";

const BACK = ["paid", "cancelled"];

export const Route = createFileRoute("/me/boost/$id")({
  beforeLoad: requireAuth,
  // Where Stripe sends the seller back; it proves nothing about the payment.
  validateSearch: (search: Record<string, unknown>): { back?: string } =>
    BACK.includes(String(search.back)) ? { back: String(search.back) } : {},
  component: BoostPage,
});
