import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { TravelLog } from "../../../types/travel-logs";
import { createTravelLog } from "../../../services/travel-logs/travel-logs-service";
import { TravelLogForm } from "./travel-log-form";

vi.mock("../../common/data-note", () => ({ DataNote: () => null }));
vi.mock("@/services/photos-service", () => ({
  PHOTO_TYPES: "image/png",
  uploadPhotos: vi.fn(() => Promise.resolve([])),
}));
vi.mock("../../../utils/toast", () => ({ showSuccess: vi.fn() }));
vi.mock("../../../services/travel-logs/travel-logs-service", () => ({
  createTravelLog: vi.fn((data) => Promise.resolve(data)),
  updateTravelLog: vi.fn(),
}));

const log = {
  id: "1",
  title: "South Iceland",
  content: "Rain.",
  location: null,
  visibility: "PUBLIC",
  photos: [],
  kind: "story",
  language: "en",
  translations: {},
} as unknown as TravelLog;

it("keeps what was typed when the same story is loaded again", async () => {
  const client = new QueryClient();
  const form = (value: TravelLog) => (
    <QueryClientProvider client={client}>
      <TravelLogForm log={value} onCancel={vi.fn()} onSuccess={vi.fn()} userId="u" />
    </QueryClientProvider>
  );
  const { rerender } = render(form(log));
  const title = await screen.findByDisplayValue("South Iceland");
  fireEvent.change(title, { target: { value: "South Island" } });
  rerender(form({ ...log }));
  expect(await screen.findByDisplayValue("South Island")).toBeTruthy();
});

beforeEach(() => sessionStorage.clear());

const type = (id: string, value: string) =>
  fireEvent.change(document.getElementById(id) as HTMLElement, {
    target: { value },
  });
const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TravelLogForm onCancel={vi.fn()} onSuccess={vi.fn()} userId="u" />
    </QueryClientProvider>
  );

it("sends an article in two languages for approval", async () => {
  open();
  fireEvent.click(
    screen.getByRole("button", { name: "travelLogs.kind.article" })
  );
  type("travel-log-title", " Picking ");
  type("travel-log-content", "Text");
  type("travel-log-language", "en");
  fireEvent.click(
    screen.getByRole("button", { name: "travelLogs.form.addLanguage" })
  );
  type("travel-log-0-language", "cs");
  const send = screen.getByRole("button", { name: "travelLogs.form.send" });
  fireEvent.submit(send.closest("form") as HTMLFormElement);
  // The other version is empty yet.
  expect(await screen.findByText("travelLogs.errors.titleRequired")).toBeTruthy();
  expect(createTravelLog).not.toHaveBeenCalled();
  type("travel-log-0-title", "Sklizeň");
  type("travel-log-0-content", "Obsah");
  fireEvent.click(send);
  await waitFor(() =>
    expect(createTravelLog).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "article",
        title: "Picking",
        language: "en",
        translations: { cs: { title: "Sklizeň", content: "Obsah" } },
        visibility: "WAITING",
        user_id: "u",
      })
    )
  );
});

it("keeps a story private when asked to, and what was typed after a reload", async () => {
  const { unmount } = open();
  type("travel-log-title", "Diary");
  type("travel-log-content", "Text");
  unmount();
  open();
  expect(screen.getByDisplayValue("Diary")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "travelLogs.form.keep" }));
  await waitFor(() =>
    expect(createTravelLog).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: "Diary", visibility: "PRIVATE" })
    )
  );
  await waitFor(() => expect(sessionStorage.length).toBe(0));
});
