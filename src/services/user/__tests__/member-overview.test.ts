import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  loadOverviewData,
  type OverviewData,
  thingsOf,
  todosOf,
} from "@/services/user/member-overview";

/** What was asked of each table, and what it answers. */
const db = vi.hoisted(() => ({
  asked: [] as { table: string; filters: string[] }[],
  answer: (_table: string, _filters: string[]): unknown => ({ data: [] }),
}));
vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (table: string) => {
      const filters: string[] = [];
      db.asked.push({ table, filters });
      const query: unknown = new Proxy(
        {},
        {
          get: (_target, method: string) =>
            method === "then"
              ? (done: (value: unknown) => void) =>
                  done(db.answer(table, filters))
              : (...args: unknown[]) => {
                  filters.push([method, ...args].join(" "));
                  return query;
                },
        }
      );
      return query;
    },
  },
}));

const ME = "me";
const TODAY = "2026-12-26";
const NOW = Date.parse("2026-12-26T12:00:00Z");

const NOTHING: OverviewData = {
  applications: [],
  applicants: [],
  jobs: [],
  listings: [],
  offersMade: [],
  offersReceived: [],
  transfers: [],
  rentals: [],
  ridesOffered: [],
  seatsAsked: [],
  seatRequests: [],
  stays: [],
  newStays: [],
  plans: [],
  ratings: [],
};
const todos = (data: Partial<OverviewData>) =>
  todosOf({ ...NOTHING, ...data }, ME, TODAY, NOW);

const sale = {
  id: "s",
  listing_id: "van",
  buyer_id: "other",
  seller_id: ME,
  buyer_confirmed: false,
  seller_confirmed: false,
  status: "pending",
  completed_at: null,
  listing: { title: "Van" },
};
const offer = {
  id: "o",
  listing_id: "van",
  status: "pending",
  offered_price: 90,
  counter_price: 95,
  currency: "EUR",
  listing: { title: "Van", status: "for_sale" },
};
const job = (id: string, valid_until: string | null) => ({
  id,
  title: id,
  company: "Farm",
  valid_until,
});
const stay = (id: string, listed_until: string) => ({
  id,
  title: id,
  listed_until,
  ended_at: null,
});
const rental = {
  id: "r",
  title: "Tent",
  owner_id: ME,
  borrower_id: "other",
  status: "pending",
  status_since: "2026-12-20T00:00:00Z",
  first_day: "2027-01-01",
  last_day: "2027-01-03",
} as OverviewData["rentals"][number];

describe("what waits for a member", () => {
  it("is empty for somebody with nothing", () => {
    expect(todos({})).toEqual([]);
  });

  it("asks each side of a sale until that side confirms", () => {
    expect(todos({ transfers: [sale] })[0]).toMatchObject({
      kind: "handover",
      href: "/me/listings/van",
    });
    expect(
      todos({ transfers: [{ ...sale, buyer_id: ME, seller_id: "other" }] })[0]
        ?.href
    ).toBe("/marketplace/listings/van");
    expect(todos({ transfers: [{ ...sale, seller_confirmed: true }] })).toEqual(
      []
    );
    // The other side's confirmation changes nothing about mine.
    expect(
      todos({ transfers: [{ ...sale, buyer_confirmed: true }] })
    ).toHaveLength(1);
  });

  it("puts offers for one thing on one row", () => {
    const listing = { id: "van", title: "Van" };
    expect(
      todos({
        offersReceived: [
          { listing },
          { listing },
          { listing: { id: "tent", title: "Tent" } },
        ],
      }).map(({ title, count }) => [title, count])
    ).toEqual([
      ["Van", 2],
      ["Tent", 1],
    ]);
  });

  it("shows a counter-offer only while the thing is for sale", () => {
    expect(todos({ offersMade: [offer] })[0]?.kind).toBe("counter");
    for (const other of [
      { ...offer, counter_price: null },
      { ...offer, status: "rejected" },
      { ...offer, listing: null },
    ]) {
      expect(todos({ offersMade: [other] })).toEqual([]);
    }
  });

  it("shows a loan to whoever has the next step", () => {
    expect(todos({ rentals: [rental] })[0]?.kind).toBe("rental");
    expect(
      todos({ rentals: [{ ...rental, owner_id: "other", borrower_id: ME }] })
    ).toEqual([]);
  });

  it("reminds of an advert in its last week", () => {
    expect(
      todos({
        jobs: [
          job("today", TODAY),
          job("in a week", "2027-01-02"),
          job("later", "2027-01-03"),
          job("over", "2026-12-25"),
          job("open", null),
        ],
      }).map(({ title }) => title)
    ).toEqual(["today", "in a week"]);
  });

  it("reminds of a place to stay in its last week", () => {
    expect(
      todos({
        stays: [
          stay("today", TODAY),
          stay("in a week", "2027-01-02"),
          stay("later", "2027-01-03"),
          stay("over", "2026-12-25"),
        ],
      })
    ).toEqual([
      { kind: "stayEnding", title: "today", count: 1, href: "/stays/today" },
      {
        kind: "stayEnding",
        title: "in a week",
        count: 1,
        href: "/stays/in a week",
      },
    ]);
  });

  it("asks for a rating only when it is known what was rated", () => {
    const done = {
      ...sale,
      status: "completed",
      completed_at: "2026-12-20T00:00:00Z",
    };
    expect(todos({ transfers: [done] })[0]).toMatchObject({
      kind: "rate",
      count: 1,
    });
    expect(todos({ transfers: [done], ratings: null })).toEqual([]);
    expect(
      todos({
        transfers: [done],
        ratings: [{ context_id: "van", reviewed_id: "other" }],
      })
    ).toEqual([]);
  });
});

describe("what a member has", () => {
  it("counts everything and shows three, live adverts first", () => {
    const listing = (id: string, status: string) => ({ id, title: id, status });
    const { listings } = thingsOf(
      {
        ...NOTHING,
        listings: [
          listing("sold", "sold"),
          listing("kept", "owned"),
          listing("offered", "for_sale"),
          listing("going", "pending_transfer"),
        ],
      },
      TODAY
    );
    expect(listings.total).toBe(4);
    expect(listings.shown.map(({ id }) => id)).toEqual([
      "going",
      "offered",
      "kept",
    ]);
  });

  it("leaves out finished loans and trips, the nearest trip first", () => {
    const plan = (id: string, start: string | null, end: string | null) => ({
      id,
      title: id,
      start_date: start,
      end_date: end,
    });
    const things = thingsOf(
      {
        ...NOTHING,
        rentals: [rental, { ...rental, id: "done", status: "completed" }],
        plans: [
          plan("someday", null, null),
          plan("over", "2026-11-01", "2026-12-25"),
          plan("now", "2026-12-01", TODAY),
          plan("next", "2027-02-01", null),
        ],
      },
      TODAY
    );
    expect(things.rentals.total).toBe(1);
    expect(things.plans.shown.map(({ id }) => id)).toEqual([
      "now",
      "next",
      "someday",
    ]);
  });
});

describe("places to stay on the overview", () => {
  const parts = { rentals: false, rides: false, stays: true };
  const bed = {
    id: "bed",
    kind: "free",
    title: "Bed",
    town: "Nelson",
    country_code: "NZ",
  };
  const isOfOthers = (filters: string[]) =>
    filters.includes(`neq owner_id ${ME}`);

  beforeEach(() => {
    db.asked = [];
    db.answer = (table, filters) => ({
      data:
        table !== "stay_offers"
          ? []
          : isOfOthers(filters)
            ? [bed]
            : [stay("mine", "2027-03-01")],
    });
  });

  it("keeps the member's own offers apart from those of others", async () => {
    const { data, incomplete } = await loadOverviewData(ME, TODAY, parts);
    expect(incomplete).toBe(false);
    expect(data.newStays).toEqual([bed]);
    expect(thingsOf(data, TODAY).stays).toMatchObject({
      total: 1,
      shown: [{ id: "mine" }],
    });
    const [mine] = db.asked.filter(
      ({ table, filters }) => table === "stay_offers" && !isOfOthers(filters)
    );
    expect(mine?.filters).toContain(`eq owner_id ${ME}`);
  });

  it("asks for nothing when the feature is off", async () => {
    const { data } = await loadOverviewData(ME, TODAY, {
      ...parts,
      stays: false,
    });
    expect(db.asked.some(({ table }) => table === "stay_offers")).toBe(false);
    expect([data.stays, data.newStays]).toEqual([[], []]);
  });

  it("says so when they do not load, and keeps the rest", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const working = db.answer;
    db.answer = (table, filters) =>
      isOfOthers(filters)
        ? { data: null, error: new Error("no") }
        : working(table, filters);
    const { data, incomplete } = await loadOverviewData(ME, TODAY, parts);
    expect(incomplete).toBe(true);
    expect(data.newStays).toEqual([]);
    expect(data.stays).toHaveLength(1);
  });
});
