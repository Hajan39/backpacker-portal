import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const globalSearch = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const navigate = vi.hoisted(() => vi.fn());
vi.mock("@/services/search/search-service", () => ({ globalSearch }));
vi.mock("@contexts/auth/auth-context", () => ({
  useAuth: () => ({ currentUser: null }),
}));
vi.mock("@/hooks/use-leave-member-page", () => ({
  useLeaveMemberPage: () => vi.fn(),
}));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  useNavigate: () => navigate,
  useRouter: () => ({ history: { push } }),
}));

import { CommandPalette, OPEN_COMMAND_PALETTE_EVENT } from "../command-palette";

const found = (title: string) => [
  { id: title, type: "job", title, url: `/marketplace/jobs/${title}` },
];

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
  );
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <CommandPalette />
    </QueryClientProvider>
  );
  act(() => {
    window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT));
  });
});

const type = (value: string) =>
  fireEvent.change(screen.getByRole("combobox"), { target: { value } });

it("opens what was found", async () => {
  globalSearch.mockResolvedValue(found("picker"));
  type("pick");
  fireEvent.click(await screen.findByText("picker"));
  expect(push).toHaveBeenCalledWith("/marketplace/jobs/picker");
});

it("says that the search failed instead of finding nothing", async () => {
  globalSearch.mockRejectedValue(new Error("offline"));
  type("pick");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "error.loadFailed"
  );
});

it("does not show an old answer under new words", async () => {
  let late = (_: unknown) => {};
  globalSearch.mockImplementation((query: string) =>
    query === "slow"
      ? new Promise((resolve) => {
          late = resolve;
        })
      : Promise.resolve(found("fresh"))
  );
  type("slow");
  await waitFor(() => expect(globalSearch).toHaveBeenCalledWith("slow"));
  type("fast");
  await screen.findByText("fresh");
  await act(async () => late(found("stale")));
  expect(screen.queryByText("stale")).toBeNull();
  expect(screen.getByText("fresh")).toBeInTheDocument();
});

it("leads to every part of the site, also shared rides", () => {
  type("rides");
  fireEvent.click(screen.getByText("rides"));
  expect(navigate).toHaveBeenCalledWith({ to: "/rides" });
});

it("always offers to search all jobs, also after typing on", async () => {
  globalSearch.mockResolvedValue([]);
  type("sp");
  await waitFor(() => expect(globalSearch).toHaveBeenCalledWith("sp"));
  type("orchard");
  fireEvent.click(await screen.findByText(/All jobs matching/));
  expect(push).toHaveBeenCalledWith("/marketplace/jobs?q=orchard");
});

it("says that nothing was found only when that is so", async () => {
  const nothing = () => screen.queryByText("No results found.");
  globalSearch.mockResolvedValue(found("picker"));
  type("zzz");
  // Still looking.
  expect(nothing()).toBeNull();
  await screen.findByText("picker");
  expect(nothing()).toBeNull();

  globalSearch.mockResolvedValue([]);
  type("zzzz");
  await waitFor(() => expect(nothing()).toBeInTheDocument());
});
