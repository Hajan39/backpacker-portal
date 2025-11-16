import { createLazyFileRoute } from "@tanstack/react-router";
import FeedbackPage from "@/pages/feedback/feedback-page";

export const Route = createLazyFileRoute("/feedback")({
  component: FeedbackPage,
});
