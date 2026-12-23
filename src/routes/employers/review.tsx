import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import ReviewPage from "@/pages/employers/review-page";
import { requireFeature } from "@/settings/features";
import { requireAuth } from "@/utils/auth-guards";

const searchSchema = z.object({
  /** Slug of the employer to review. */
  employer: z.string().optional(),
  /** One of the member's own reviews to edit. */
  review: z.string().optional(),
});

export const Route = createFileRoute("/employers/review")({
  beforeLoad: ({ location }) => {
    requireFeature("employers");
    return requireAuth({ location });
  },
  validateSearch: searchSchema,
  component: ReviewPage,
});
