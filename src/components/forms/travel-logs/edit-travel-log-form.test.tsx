import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { TravelLog } from "../../../types/travel-logs";
import { EditTravelLogForm } from "./edit-travel-log-form";

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/services/photos-service", () => ({ uploadPhotos: vi.fn() }));
vi.mock("../../../services/travel-logs/travel-logs-service", () => ({
  updateTravelLog: vi.fn(),
}));

const log = {
  id: "1",
  title: "South Iceland",
  content: "Rain.",
  location: null,
  visibility: "PUBLIC",
  photos: [],
} as unknown as TravelLog;

it("keeps what was typed when the same story is loaded again", async () => {
  const client = new QueryClient();
  const form = (value: TravelLog) => (
    <QueryClientProvider client={client}>
      <EditTravelLogForm log={value} />
    </QueryClientProvider>
  );
  const { rerender } = render(form(log));
  const title = await screen.findByDisplayValue("South Iceland");
  fireEvent.change(title, { target: { value: "South Island" } });
  rerender(form({ ...log }));
  expect(await screen.findByDisplayValue("South Island")).toBeTruthy();
});
