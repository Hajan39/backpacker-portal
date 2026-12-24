import { beforeEach, describe, expect, it, vi } from "vitest";

const RENTAL = "11111111-1111-4111-8111-111111111111";
const ME = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";
const FILE = "44444444-4444-4444-8444-444444444444";

const mock = vi.hoisted(() => ({
  files: [] as string[],
  rentals: [] as { id: string; status: string }[],
  removed: [] as string[],
  seconds: 0,
}));
vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        or: () => Promise.resolve({ data: mock.rentals, error: null }),
      }),
    }),
    storage: {
      from: () => ({
        list: () =>
          Promise.resolve({
            data: mock.files.map((name) => ({ name })),
            error: null,
          }),
        createSignedUrls: (paths: string[], seconds: number) => {
          mock.seconds = seconds;
          return Promise.resolve({
            data: paths.map((path) => ({ path, signedUrl: `signed:${path}` })),
            error: null,
          });
        },
        remove: (paths: string[]) => {
          mock.removed.push(...paths);
          return Promise.resolve({ data: paths, error: null });
        },
      }),
    },
  },
}));

import { deleteMyRentalPhotos, getRentalPhotos } from "../rental-photos";

beforeEach(() => {
  mock.files = [
    `handover-${ME}-${FILE}.jpg`,
    `return-${OTHER}-${FILE}.jpg`,
    "something-else.html",
  ];
  mock.rentals = [{ id: RENTAL, status: "completed" }];
  mock.removed = [];
});

describe("photos of a rental", () => {
  it("are read through links that expire", async () => {
    expect(await getRentalPhotos(RENTAL)).toEqual([
      {
        path: `${RENTAL}/handover-${ME}-${FILE}.jpg`,
        stage: "handover",
        uploaderId: ME,
        url: `signed:${RENTAL}/handover-${ME}-${FILE}.jpg`,
      },
      {
        path: `${RENTAL}/return-${OTHER}-${FILE}.jpg`,
        stage: "return",
        uploaderId: OTHER,
        url: `signed:${RENTAL}/return-${OTHER}-${FILE}.jpg`,
      },
    ]);
    expect(mock.seconds).toBeLessThanOrEqual(300);
  });

  it("go with the account, but only the member's own", async () => {
    await deleteMyRentalPhotos(ME);
    expect(mock.removed).toEqual([`${RENTAL}/handover-${ME}-${FILE}.jpg`]);
  });

  it.each(["active", "returned"])("stay while a thing is %s", async (status) => {
    mock.rentals = [{ id: RENTAL, status }];
    await expect(deleteMyRentalPhotos(ME)).rejects.toThrow("rental_open");
    expect(mock.removed).toEqual([]);
  });
});
