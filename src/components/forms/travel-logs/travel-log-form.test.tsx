import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { TravelLog } from "../../../types/travel-logs";
import { createTravelLog } from "../../../services/travel-logs/travel-logs-service";
import { noteStoryWriting } from "../../../services/travel-logs/writing-service";
import { TravelLogForm } from "./travel-log-form";

vi.mock("../../common/data-note", () => ({ DataNote: () => null }));
vi.mock("@/services/photos-service", () => ({
  PHOTO_TYPES: "image/png",
  forgetPhotos: vi.fn(() => Promise.resolve()),
  uploadPhotos: vi.fn(() => Promise.resolve([])),
}));
vi.mock("./author-links", () => ({ AuthorLinks: () => null }));
vi.mock("./similar-stories", () => ({ SimilarStories: () => null }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, params, children }: { to: string; params: object; children: string }) => (
    <a href={`${to} ${JSON.stringify(params)}`}>{children}</a>
  ),
}));
vi.mock("../../../services/travel-logs/writing-service", async (original) => ({
  ...(await original<typeof import("../../../services/travel-logs/writing-service")>()),
  noteStoryWriting: vi.fn(),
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
    screen.getByRole("radio", { name: "travelLogs.kind.article" })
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

it("tells how a sent story was written", async () => {
  vi.mocked(createTravelLog).mockResolvedValueOnce({ id: "9", visibility: "WAITING" } as TravelLog);
  open();
  type("travel-log-title", "Diary");
  const text = document.getElementById("travel-log-content") as HTMLElement;
  fireEvent.paste(text, { clipboardData: { getData: () => "x".repeat(700) } });
  type("travel-log-content", "x".repeat(700));
  fireEvent.click(screen.getByRole("button", { name: "travelLogs.form.send" }));
  await waitFor(() =>
    expect(noteStoryWriting).toHaveBeenCalledWith("9", {
      seconds: expect.any(Number),
      pasted: 700,
    })
  );
});

it("leads to the own story that says the same, and keeps the text", async () => {
  vi.mocked(createTravelLog).mockRejectedValueOnce(
    new Error("Failed", {
      cause: { code: "23514", message: "same_text", details: '{"id":"7","mine":true}' },
    })
  );
  open();
  type("travel-log-title", "Again");
  type("travel-log-content", "The same");
  fireEvent.click(screen.getByRole("button", { name: "travelLogs.form.send" }));
  expect(await screen.findByText("travelLogs.refused.same_text")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "travelLogs.similar.editMine" }).getAttribute("href")
  ).toContain('"logId":"7"');
  expect(screen.getByDisplayValue("The same")).toBeTruthy();
});

it("formats the text with the buttons and shows it as readers will see it", () => {
  open();
  type("travel-log-title", "Farm");
  type("travel-log-content", "Money");
  const text = document.getElementById("travel-log-content") as HTMLTextAreaElement;
  text.setSelectionRange(5, 5);
  fireEvent.click(screen.getByRole("button", { name: "travelLogs.form.tools.heading" }));
  expect(text.value).toBe("## Money");
  fireEvent.click(screen.getByRole("button", { name: "travelLogs.form.preview" }));
  expect(screen.getByRole("heading", { name: "Money" })).toBeTruthy();
});
