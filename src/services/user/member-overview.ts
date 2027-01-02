import {
  getMyRentals,
  isOpen,
  needsMe,
  type Rental,
} from "@/services/rentals/rentals-service";
import { dealsToRate } from "@/services/reviews/deals-to-rate";
import { newestStays } from "@/services/stays/stays-service";
import { supabase } from "@/settings/supabase";
import { earliestToday } from "@/utils/local-date";

/*
 * What a member sees on the home page: what waits for them and what they have
 * here, and the newest places to stay of others. Every other query asks only for
 * the member's own rows; row level security would let administrators read more.
 */

const MAX_ROWS = 100;
const DAY_MS = 86_400_000;
/** An advert that ends within a week is worth a reminder. */
const ENDING_DAYS = 7;
const ROWS_SHOWN = 3;

type Rows<T> = PromiseLike<{ data: T | null; error: unknown }>;

async function rows<T>(query: Rows<T[]>): Promise<T[]> {
  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return data ?? [];
}

const applications = (me: string) =>
  rows(
    supabase
      .from("applications")
      .select("id, status, job:jobs(id, title, company)")
      .eq("applicant_id", me)
      .neq("status", "WITHDRAWN")
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS)
  );

const applicants = (me: string) =>
  rows(
    supabase
      .from("applications")
      .select("job:jobs!inner(id, title)")
      .eq("job.author_id", me)
      .is("job.closed_at", null)
      .eq("status", "PENDING")
      .limit(MAX_ROWS)
  );

const jobs = (me: string) =>
  rows(
    supabase
      .from("jobs")
      .select("id, title, company, valid_until")
      .eq("author_id", me)
      .is("source", null)
      .is("closed_at", null)
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS)
  );

const listings = (me: string) =>
  rows(
    supabase
      .from("listings")
      .select("id, title, status")
      .eq("owner_id", me)
      .neq("status", "deleted")
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS)
  );

const offersMade = (me: string) =>
  rows(
    supabase
      .from("listing_offers")
      .select(
        "id, listing_id, status, offered_price, counter_price, currency, listing:listings(title, status)"
      )
      .eq("buyer_id", me)
      .in("status", ["pending", "accepted", "rejected"])
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS)
  );

/** With a counter-offer it is the buyer's turn. */
const offersReceived = (me: string) =>
  rows(
    supabase
      .from("listing_offers")
      .select("listing:listings!inner(id, title)")
      .eq("seller_id", me)
      .eq("status", "pending")
      .is("counter_price", null)
      .eq("listing.status", "for_sale")
      .limit(MAX_ROWS)
  );

const transfers = (me: string) =>
  rows(
    supabase
      .from("listing_transfers")
      .select(
        "id, listing_id, buyer_id, seller_id, buyer_confirmed, seller_confirmed, status, completed_at, listing:listings(title)"
      )
      .or(`buyer_id.eq.${me},seller_id.eq.${me}`)
      .in("status", ["pending", "completed"])
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS)
  );

const RIDE = "id, from_town, to_town, departure_date";

const ridesOffered = (me: string, today: string) =>
  rows(
    supabase
      .from("rides")
      .select(RIDE)
      .eq("driver_id", me)
      .is("cancelled_at", null)
      .gte("departure_date", today)
      .order("departure_date")
      .limit(MAX_ROWS)
  );

const seatsAsked = (me: string, today: string) =>
  rows(
    supabase
      .from("ride_requests")
      .select(`status, ride:rides!inner(${RIDE})`)
      .eq("member_id", me)
      .in("status", ["pending", "accepted"])
      .is("ride.cancelled_at", null)
      .gte("ride.departure_date", today)
      .limit(MAX_ROWS)
  );

const seatRequests = (me: string, today: string) =>
  rows(
    supabase
      .from("ride_requests")
      .select(`ride:rides!inner(${RIDE})`)
      .eq("ride.driver_id", me)
      .eq("status", "pending")
      .is("ride.cancelled_at", null)
      .gte("ride.departure_date", today)
      .limit(MAX_ROWS)
  );

/** Like jobs: what was taken off the site is left out, what ran out is not. */
const stays = (me: string) =>
  rows(
    supabase
      .from("stay_offers")
      .select("id, title, listed_until, ended_at")
      .eq("owner_id", me)
      .is("ended_at", null)
      .order("listed_until", { ascending: false })
      .limit(MAX_ROWS)
  );

const PLAN = "id, title, start_date, end_date";

async function plans(me: string) {
  const [own, shared] = await Promise.all([
    rows(
      supabase
        .from("travel_plans")
        .select(PLAN)
        .eq("owner_id", me)
        .limit(MAX_ROWS)
    ),
    rows(
      supabase
        .from("travel_plans")
        .select(`${PLAN}, travel_plan_members!inner(user_id)`)
        .eq("travel_plan_members.user_id", me)
        .limit(MAX_ROWS)
    ),
  ]);
  const known = new Set(own.map(({ id }) => id));
  return [...own, ...shared.filter(({ id }) => !known.has(id))];
}

const ratings = (me: string) =>
  rows(
    supabase
      .from("reviews")
      .select("context_id, reviewed_id")
      .eq("reviewer_id", me)
      .limit(MAX_ROWS)
  );

/** Row level security empties what the member may not see any more. */
type MayBeGone<T, K extends keyof T> = Omit<T, K> & { [P in K]: T[P] | null };
type RowOf<F extends (...args: never[]) => Promise<unknown[]>> = Awaited<
  ReturnType<F>
>[number];

export type OverviewData = {
  applications: MayBeGone<RowOf<typeof applications>, "job">[];
  applicants: Awaited<ReturnType<typeof applicants>>;
  jobs: Awaited<ReturnType<typeof jobs>>;
  listings: Awaited<ReturnType<typeof listings>>;
  offersMade: MayBeGone<RowOf<typeof offersMade>, "listing">[];
  offersReceived: Awaited<ReturnType<typeof offersReceived>>;
  transfers: MayBeGone<RowOf<typeof transfers>, "listing">[];
  rentals: Rental[];
  ridesOffered: Awaited<ReturnType<typeof ridesOffered>>;
  seatsAsked: Awaited<ReturnType<typeof seatsAsked>>;
  seatRequests: Awaited<ReturnType<typeof seatRequests>>;
  stays: Awaited<ReturnType<typeof stays>>;
  /** Of other members. */
  newStays: Awaited<ReturnType<typeof newestStays>>;
  plans: Awaited<ReturnType<typeof plans>>;
  /** Null when it is not known what has been rated. */
  ratings: Awaited<ReturnType<typeof ratings>> | null;
};

export type OverviewParts = {
  rentals: boolean;
  rides: boolean;
  stays: boolean;
};

/** One part that does not load must not hide the others. */
export async function loadOverviewData(
  me: string,
  today: string,
  parts: OverviewParts
): Promise<{ data: OverviewData; incomplete: boolean }> {
  let incomplete = false;
  const part = async <T, F>(load: Promise<T>, otherwise: F): Promise<T | F> => {
    try {
      return await load;
    } catch (error) {
      console.warn("A part of the overview did not load:", error);
      incomplete = true;
      return otherwise;
    }
  };
  const none = Promise.resolve([]);
  const [
    applicationRows,
    applicantRows,
    jobRows,
    listingRows,
    madeRows,
    receivedRows,
    transferRows,
    rentalRows,
    rideRows,
    askedRows,
    requestRows,
    stayRows,
    newStayRows,
    planRows,
    ratingRows,
  ] = await Promise.all([
    part(applications(me), []),
    part(applicants(me), []),
    part(jobs(me), []),
    part(listings(me), []),
    part(offersMade(me), []),
    part(offersReceived(me), []),
    part(transfers(me), []),
    part(parts.rentals ? getMyRentals(me) : none, []),
    part(parts.rides ? ridesOffered(me, today) : none, []),
    part(parts.rides ? seatsAsked(me, today) : none, []),
    part(parts.rides ? seatRequests(me, today) : none, []),
    part(parts.stays ? stays(me) : none, []),
    part(parts.stays ? newestStays(me, earliestToday()) : none, []),
    part(plans(me), []),
    part(ratings(me), null),
  ]);
  return {
    data: {
      applications: applicationRows,
      applicants: applicantRows,
      jobs: jobRows,
      listings: listingRows,
      offersMade: madeRows,
      offersReceived: receivedRows,
      transfers: transferRows,
      rentals: rentalRows,
      ridesOffered: rideRows,
      seatsAsked: askedRows,
      seatRequests: requestRows,
      stays: stayRows,
      newStays: newStayRows,
      plans: planRows,
      ratings: ratingRows,
    },
    incomplete,
  };
}

export type TodoKind =
  | "handover"
  | "rental"
  | "offers"
  | "counter"
  | "applicants"
  | "seats"
  | "ending"
  | "stayEnding"
  | "rate";

export type Todo = {
  kind: TodoKind;
  /** Missing where one row stands for several things. */
  title?: string;
  count: number;
  href: string;
};

type Ride = OverviewData["ridesOffered"][number];
const rideName = (ride: Ride) => `${ride.from_town} → ${ride.to_town}`;

/** Three offers for one tent are one thing to look at. */
function grouped(
  kind: TodoKind,
  items: { id: string; title: string }[],
  href: (id: string) => string
): Todo[] {
  const byId = new Map<string, Todo>();
  for (const { id, title } of items) {
    const seen = byId.get(id);
    if (seen) {
      seen.count += 1;
    } else {
      byId.set(id, { kind, title, count: 1, href: href(id) });
    }
  }
  return [...byId.values()];
}

/** What waits for this member, the most pressing first. */
export function todosOf(
  data: OverviewData,
  me: string,
  today: string,
  now = Date.now()
): Todo[] {
  const soon = new Date(Date.parse(today) + ENDING_DAYS * DAY_MS)
    .toISOString()
    .slice(0, 10);
  const deals =
    data.ratings === null
      ? 0
      : dealsToRate(me, data.transfers, data.rentals, data.ratings, now).length;
  return [
    ...data.transfers
      .filter(
        (sale) =>
          sale.status === "pending" &&
          !(sale.seller_id === me
            ? sale.seller_confirmed
            : sale.buyer_confirmed)
      )
      .map((sale) => ({
        kind: "handover" as const,
        title: sale.listing?.title,
        count: 1,
        href:
          sale.seller_id === me
            ? `/me/listings/${sale.listing_id}`
            : `/marketplace/listings/${sale.listing_id}`,
      })),
    ...data.rentals
      .filter((rental) => needsMe(rental, me, today))
      .map((rental) => ({
        kind: "rental" as const,
        title: rental.title,
        count: 1,
        href: `/me/rentals/${rental.id}`,
      })),
    ...grouped(
      "offers",
      data.offersReceived.map(({ listing }) => listing),
      (id) => `/me/listings/${id}`
    ),
    ...data.offersMade
      .filter(
        (offer) =>
          offer.status === "pending" &&
          offer.counter_price !== null &&
          offer.listing?.status === "for_sale"
      )
      .map((offer) => ({
        kind: "counter" as const,
        title: offer.listing?.title,
        count: 1,
        href: "/me/listings?tab=offers",
      })),
    ...grouped(
      "applicants",
      data.applicants.map(({ job }) => job),
      (id) => `/me/jobs/${id}`
    ),
    ...grouped(
      "seats",
      data.seatRequests.map(({ ride }) => ({
        id: ride.id,
        title: rideName(ride),
      })),
      (id) => `/rides/${id}`
    ),
    ...data.jobs
      .filter(
        ({ valid_until }) =>
          valid_until !== null && valid_until >= today && valid_until <= soon
      )
      .map((job) => ({
        kind: "ending" as const,
        title: job.title,
        count: 1,
        href: "/me/jobs",
      })),
    ...data.stays
      .filter(
        ({ listed_until }) => listed_until >= today && listed_until <= soon
      )
      .map((stay) => ({
        kind: "stayEnding" as const,
        title: stay.title,
        count: 1,
        href: `/stays/${stay.id}`,
      })),
    ...(deals > 0
      ? [{ kind: "rate" as const, count: deals, href: "/me/listings" }]
      : []),
  ];
}

export type Things = {
  [K in
    | "applications"
    | "jobs"
    | "listings"
    | "offersMade"
    | "rentals"
    | "stays"
    | "plans"]: { total: number; shown: OverviewData[K] };
} & {
  rides: { total: number; shown: { ride: Ride; status: string | null }[] };
};

/** What the member has here: how many of each and the few worth showing. */
export function thingsOf(data: OverviewData, today: string): Things {
  const few = <T>(all: T[]) => ({
    total: all.length,
    shown: all.slice(0, ROWS_SHOWN),
  });
  // Sold things are history; what is offered now comes first.
  const order = ["pending_transfer", "for_sale", "owned", "sold"];
  const rank = ({ status }: { status: string | null }) =>
    order.indexOf(status ?? "owned");
  const rides = [
    ...data.ridesOffered.map((ride) => ({ ride, status: null })),
    ...data.seatsAsked.map(({ ride, status }) => ({ ride, status })),
  ].sort((a, b) => a.ride.departure_date.localeCompare(b.ride.departure_date));
  const ahead = data.plans
    .filter(({ start_date, end_date }) => {
      const last = end_date ?? start_date;
      return last === null || last >= today;
    })
    // A plan without a date comes after those that have one.
    .sort((a, b) => (a.start_date ?? "9").localeCompare(b.start_date ?? "9"));
  return {
    applications: few(data.applications),
    jobs: few(data.jobs),
    listings: few([...data.listings].sort((a, b) => rank(a) - rank(b))),
    offersMade: few(data.offersMade),
    rentals: few(data.rentals.filter(isOpen)),
    rides: few(rides),
    stays: few(data.stays),
    plans: few(ahead),
  };
}
