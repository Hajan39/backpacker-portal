import { createFileRoute, redirect } from "@tanstack/react-router";

/** The former address of a member's profile. */
export const Route = createFileRoute("/community_/$uid")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/users/$uid", params, replace: true });
  },
});
