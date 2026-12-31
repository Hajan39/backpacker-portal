import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { getMyBlock } from "@/services/user/account-service";
import { BlockedNotice } from "./blocked-notice";

const state = vi.hoisted(() => ({ profile: null as { id: string } | null }));
vi.mock("@/contexts/auth/auth-context", () => ({
  useAuth: () => ({ currentUser: { id: "m1" } }),
}));
vi.mock("@/contexts/user/user-context", () => ({ useUser: () => state }));
vi.mock("@/services/user/account-service", () => ({ getMyBlock: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ Link: () => null }));

beforeEach(() => {
  state.profile = null;
  // The block of a deleted account moves to the new one with its profile.
  vi.mocked(getMyBlock).mockImplementation(() =>
    Promise.resolve(state.profile && { reason: "Spam", until: null })
  );
});

it("does not take an answer from before the profile for the truth", async () => {
  const client = new QueryClient();
  const notice = () => (
    <QueryClientProvider client={client}>
      <BlockedNotice />
    </QueryClientProvider>
  );
  const { rerender } = render(notice());
  await Promise.resolve();
  expect(getMyBlock).not.toHaveBeenCalled();
  state.profile = { id: "m1" };
  rerender(notice());
  expect(await screen.findByTestId("blocked-notice")).toBeVisible();
});
