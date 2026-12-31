import { beforeEach, expect, it, vi } from "vitest";
import { storePhotos, tidyStayPhotos } from "./stay-photos";

const { upload, capture, storage, offers } = vi.hoisted(() => ({
  upload: vi.fn(),
  capture: vi.fn(),
  storage: { list: vi.fn(), remove: vi.fn() },
  offers: vi.fn(),
}));
vi.mock("@/services/photos-service", () => ({
  STAY_BUCKET: "stays",
  uploadStayPhoto: upload,
}));
vi.mock("@/settings/sentry", () => ({
  SentryUtils: { captureException: capture },
}));
vi.mock("@/settings/supabase", () => ({
  supabase: {
    storage: { from: () => storage },
    from: () => ({ select: () => ({ eq: offers }) }),
  },
}));

const url = (name: string) => `https://db.test/public/stays/${name}`;
const file = (name: string, created = new Date()) => ({
  name,
  created_at: created.toISOString(),
});
const LONG_AGO = new Date("2026-01-01");

beforeEach(() => {
  vi.clearAllMocks();
  storage.remove.mockResolvedValue({ error: null });
});

it("keeps the order and sends no photo twice after a failure", async () => {
  const [first, second] = [new File(["1"], "a.jpg"), new File(["2"], "a.jpg")];
  const stored = new Map<File, string>();
  upload.mockImplementation((photo: File) =>
    photo === first
      ? Promise.resolve(url("1.jpg"))
      : Promise.reject(new Error("offline"))
  );
  const photos = [second, url("old.jpg"), first];
  await expect(storePhotos(photos, stored)).rejects.toThrow("offline");

  upload.mockResolvedValue(url("2.jpg"));
  expect(await storePhotos(photos, stored)).toEqual([
    url("2.jpg"),
    url("old.jpg"),
    url("1.jpg"),
  ]);
  expect(upload.mock.calls.filter(([photo]) => photo === first)).toHaveLength(1);
});

it("deletes what was taken off and what was left behind, nothing else", async () => {
  storage.list.mockResolvedValue({
    data: [
      file("shown.jpg", LONG_AGO),
      file("dropped.jpg"),
      file("dropped-but-in-another-offer.jpg"),
      file("left-behind.jpg", LONG_AGO),
      file("being-sent-in-another-tab.jpg"),
    ],
    error: null,
  });
  offers.mockResolvedValue({
    data: [
      { photos: [url("shown.jpg")] },
      { photos: [url("dropped-but-in-another-offer.jpg")] },
    ],
    error: null,
  });
  await tidyStayPhotos("me", [
    url("dropped.jpg"),
    url("dropped-but-in-another-offer.jpg"),
  ]);
  expect(storage.remove).toHaveBeenCalledWith([
    "dropped.jpg",
    "left-behind.jpg",
  ]);
});

it("deletes nothing when it cannot read what the offers show", async () => {
  storage.list.mockResolvedValue({
    data: [file("shown.jpg", LONG_AGO)],
    error: null,
  });
  offers.mockResolvedValue({ data: null, error: new Error("down") });
  await tidyStayPhotos("me", []);
  expect(storage.remove).not.toHaveBeenCalled();
  expect(capture).toHaveBeenCalled();
});

it("reads all pages before it deletes, and deletes in parts", async () => {
  const names = Array.from({ length: 2001 }, (_, i) => file(`${i}.jpg`, LONG_AGO));
  storage.list.mockImplementation(
    (_path: string, { limit, offset }: { limit: number; offset: number }) =>
      Promise.resolve({ data: names.slice(offset, offset + limit), error: null })
  );
  offers.mockResolvedValue({ data: [{ photos: [url("5.jpg")] }], error: null });
  await tidyStayPhotos("me", [url("2000.jpg")]);
  const deleted = storage.remove.mock.calls.map(([part]) => part);
  expect(deleted.map((part) => part.length)).toEqual([1000, 1000]);
  expect(deleted.flat()).toContain("2000.jpg");
  expect(deleted.flat()).not.toContain("5.jpg");
});

it("deletes nothing when a later page cannot be read", async () => {
  storage.list
    .mockResolvedValueOnce({
      data: Array.from({ length: 1000 }, (_, i) => file(`${i}.jpg`, LONG_AGO)),
      error: null,
    })
    .mockResolvedValueOnce({ data: null, error: new Error("down") });
  offers.mockResolvedValue({ data: [], error: null });
  await tidyStayPhotos("me", []);
  expect(storage.remove).not.toHaveBeenCalled();
  expect(capture).toHaveBeenCalled();
});

it("deletes nothing when there may be offers it did not read", async () => {
  storage.list.mockResolvedValue({ data: [file("a.jpg", LONG_AGO)], error: null });
  offers.mockResolvedValue({
    data: Array.from({ length: 1000 }, () => ({ photos: [] })),
    error: null,
  });
  await tidyStayPhotos("me", []);
  expect(storage.remove).not.toHaveBeenCalled();
});
