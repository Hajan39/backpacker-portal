import { useQuery } from "@tanstack/react-query";
import { Link, type LinkProps } from "@tanstack/react-router";
import {
  Backpack,
  Bed,
  Briefcase,
  CalendarClock,
  Car,
  ChevronRight,
  FileText,
  Handshake,
  type LucideIcon,
  Map as MapIcon,
  MessageCircle,
  Package,
  Star,
  Tag,
  Tent,
  Users,
} from "lucide-react";
import { type ReactNode, Suspense, useLayoutEffect } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
import { ProfileQuestion } from "@/components/home/profile-question";
import { StatusText } from "@/components/rentals/rental-ui";
import { isOnSite } from "@/components/stays/stay-parts";
import { Button } from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth/auth-context";
import { useMessages } from "@/contexts/messages/messages-context";
import { useIsPhone } from "@/hooks/use-is-phone";
import { localToday } from "@/services/rentals/rental-days";
import {
  loadOverviewData,
  type OverviewData,
  type Things,
  type Todo,
  type TodoKind,
  thingsOf,
  todosOf,
} from "@/services/user/member-overview";
import { isFeatureEnabled } from "@/settings/features";
import { removeBootScreen } from "@/utils/boot-screen";
import { countryName } from "@/utils/country-names";
import { formatPrice } from "@/utils/currency";
import { isJobExpired } from "@/utils/job-expiry";
import { formatDay, formatShortDay } from "@/utils/local-date";

const TODO_ICONS: Record<TodoKind | "messages", LucideIcon> = {
  messages: MessageCircle,
  handover: Handshake,
  rental: Tent,
  offers: Tag,
  counter: Tag,
  applicants: FileText,
  seats: Users,
  ending: CalendarClock,
  stayEnding: CalendarClock,
  rate: Star,
};
const TODOS_SHOWN = 6;

const ROW_CLASS =
  "flex min-h-14 items-center gap-3 px-3 py-1.5 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 sm:px-4 sm:py-2";
const LIST_CLASS =
  "divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs";

function TodoRow({
  todo,
}: {
  todo: Todo | (Omit<Todo, "kind"> & { kind: "messages" });
}) {
  const { t } = useTranslation("dashboard");
  const Icon = TODO_ICONS[todo.kind];
  return (
    <li>
      <Link
        className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
        data-testid={`todo-${todo.kind}`}
        to={todo.href as "/"}
      >
        <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-foreground">
            {t(`todo.${todo.kind}`)}
            {todo.count > 1 && `: ${todo.count}`}
          </span>
          {todo.title && (
            <span className="block truncate text-muted-foreground text-sm">
              {todo.title}
            </span>
          )}
        </span>
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 text-muted-foreground"
        />
      </Link>
    </li>
  );
}

type Item = { key: string; href?: string; title: string; note: ReactNode };
type Group = {
  id: keyof Things;
  Icon: LucideIcon;
  title: string;
  total: number;
  to: LinkProps["to"];
  search?: { tab: string };
  items: Item[];
};

/** On a phone: one row with the newest thing and how it stands. */
function PhoneRow({ id, Icon, title, total, to, search, items }: Group) {
  const [latest] = items;
  return (
    <li>
      <Link
        className={ROW_CLASS}
        data-testid={`mine-${id}`}
        search={search as never}
        to={to}
      >
        <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-foreground">{title}</span>
          {latest && (
            <span className="flex text-muted-foreground text-sm">
              <span className="truncate">{latest.title}</span>
              {latest.note && (
                <span className="shrink-0 whitespace-pre">
                  {" "}
                  · {latest.note}
                </span>
              )}
            </span>
          )}
        </span>
        <span className="text-muted-foreground text-sm">{total}</span>
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 text-muted-foreground"
        />
      </Link>
    </li>
  );
}

function Card({ id, Icon, title, total, to, search, items }: Group) {
  const { t } = useTranslation("dashboard");
  return (
    <section
      aria-labelledby={`mine-${id}`}
      className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-xs"
      data-testid={`mine-${id}`}
    >
      <h3
        className="flex items-center gap-2 font-semibold text-foreground text-lg"
        id={`mine-${id}`}
      >
        <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1 break-words">{title}</span>
        <span className="font-normal text-muted-foreground text-sm">
          {total}
        </span>
      </h3>
      <ul className="mt-2 flex-1 divide-y divide-border">
        {items.map(({ key, href, title: name, note }) => (
          <li className="py-1" key={key}>
            {href ? (
              <Link
                className="flex min-h-11 items-center break-words font-medium text-foreground hover:text-primary hover:underline"
                to={href as "/"}
              >
                <span className="line-clamp-2">{name}</span>
              </Link>
            ) : (
              <p className="flex min-h-11 items-center font-medium text-foreground">
                {name}
              </p>
            )}
            <p className="pb-2 text-muted-foreground text-sm">{note}</p>
          </li>
        ))}
      </ul>
      <Link
        aria-label={`${t("showAll")}: ${title}`}
        className="inline-flex min-h-11 items-center font-medium text-primary text-sm underline underline-offset-2"
        search={search as never}
        to={to}
      >
        {t("showAll")}
      </Link>
    </section>
  );
}

/** What there is of each kind, in words; kinds without anything left out. */
function useGroups(things: Things): Group[] {
  const { t, i18n } = useTranslation(["translation", "rides", "stays"]);
  const phone = useIsPhone();
  const language = i18n.resolvedLanguage;
  const day = (value: string) =>
    phone ? formatShortDay(value, language) : formatDay(value, language);
  const answer = (status: string | null) =>
    t(
      `listings.offers.status.${(status ?? "pending").toLowerCase()}` as "listings.offers.status.pending"
    );
  const listingStatus = (status: string | null) => {
    switch (status) {
      case "for_sale":
        return t("listings.stats.forSale");
      case "pending_transfer":
        return t("listings.transfer.status.pending");
      case "sold":
        return t("listings.stats.sold");
      default:
        return t("listings.stats.inInventory");
    }
  };
  const jobNote = (job: Things["jobs"]["shown"][number]) => {
    if (phone) {
      return null;
    }
    if (!job.valid_until) {
      return job.company;
    }
    const date = formatDay(job.valid_until, language);
    return isJobExpired(job)
      ? t("jobs.my.expired", { date })
      : t("jobs.my.validUntil", { date });
  };
  const stayNote = (stay: Things["stays"]["shown"][number]) => {
    const date = day(stay.listed_until);
    if (isOnSite(stay)) {
      return phone
        ? t("dashboard:until", { date })
        : t("stays:listedUntil", { date });
    }
    return phone ? answer("expired") : t("stays:ended");
  };
  const {
    applications,
    jobs,
    listings,
    offersMade,
    rentals,
    rides,
    stays,
    plans,
  } = things;
  const groups: Group[] = [
    {
      id: "applications",
      Icon: FileText,
      title: t("applications.myApplications.title"),
      total: applications.total,
      to: "/me/applications",
      items: applications.shown.map(({ id, job, status }) => ({
        key: id,
        href: job ? `/marketplace/jobs/${job.id}` : undefined,
        title: job?.title ?? t("common.unknown"),
        note: phone
          ? answer(status)
          : [job?.company, answer(status)].filter(Boolean).join(" · "),
      })),
    },
    {
      id: "jobs",
      Icon: Briefcase,
      title: t("jobs.my.menu"),
      total: jobs.total,
      to: "/me/jobs",
      items: jobs.shown.map((job) => ({
        key: job.id,
        href: `/me/jobs/${job.id}`,
        title: job.title,
        note: jobNote(job),
      })),
    },
    {
      id: "listings",
      Icon: Package,
      title: t("navigation.myListings"),
      total: listings.total,
      to: "/me/listings",
      items: listings.shown.map((listing) => ({
        key: listing.id,
        href: `/me/listings/${listing.id}`,
        title: listing.title,
        note: listingStatus(listing.status),
      })),
    },
    {
      id: "offersMade",
      Icon: Tag,
      title: t("dashboard:offersMade"),
      total: offersMade.total,
      to: "/me/listings",
      search: { tab: "offers" },
      items: offersMade.shown.map((offer) => ({
        key: offer.id,
        // Sold to somebody else, it cannot be opened any more.
        href: offer.listing
          ? `/marketplace/listings/${offer.listing_id}`
          : undefined,
        title: offer.listing?.title ?? t("listings.offers.unknownListing"),
        note: phone
          ? answer(offer.status)
          : `${formatPrice(offer.offered_price, offer.currency, language)} · ${answer(offer.status)}`,
      })),
    },
    {
      id: "rentals",
      Icon: Tent,
      title: t("listings.rental.tab"),
      total: rentals.total,
      to: "/me/listings",
      search: { tab: "rentals" },
      items: rentals.shown.map((rental) => ({
        key: rental.id,
        href: `/me/rentals/${rental.id}`,
        title: rental.title,
        note: phone ? (
          `${day(rental.first_day)} – ${day(rental.last_day)}`
        ) : (
          <>
            {day(rental.first_day)} – {day(rental.last_day)}
            {" · "}
            <StatusText rental={rental} />
          </>
        ),
      })),
    },
    {
      id: "rides",
      Icon: Car,
      title: t("areaLinks.rides"),
      total: rides.total,
      to: "/rides",
      items: rides.shown.map(({ ride, status }) => ({
        key: ride.id,
        href: `/rides/${ride.id}`,
        title: `${ride.from_town} → ${ride.to_town}`,
        note:
          status && !phone
            ? `${day(ride.departure_date)} · ${t(`rides:status.${status as "pending"}`)}`
            : day(ride.departure_date),
      })),
    },
    {
      id: "stays",
      Icon: Bed,
      title: t("areaLinks.stays"),
      total: stays.total,
      // The list starts with what others offer.
      to:
        phone && stays.total === 1
          ? (`/stays/${stays.shown[0].id}` as "/stays")
          : "/stays",
      items: stays.shown.map((stay) => ({
        key: stay.id,
        href: `/stays/${stay.id}`,
        title: stay.title,
        note: stayNote(stay),
      })),
    },
    {
      id: "plans",
      Icon: MapIcon,
      title: t("navigation.myTravelPlans"),
      total: plans.total,
      to: "/me/travel",
      items: plans.shown.map((plan) => ({
        key: plan.id,
        href: `/travel/${plan.id}`,
        title: plan.title,
        note: [plan.start_date, phone ? null : plan.end_date]
          .filter((value) => value !== null)
          .map(day)
          .join(" – "),
      })),
    },
  ];
  return groups.filter(({ total }) => total > 0);
}

function Mine({ things }: { things: Things }) {
  const groups = useGroups(things);
  return useIsPhone() ? (
    <ul className={LIST_CLASS}>
      {groups.map((group) => (
        <PhoneRow key={group.id} {...group} />
      ))}
    </ul>
  ) : (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {groups.map((group) => (
        <Card key={group.id} {...group} />
      ))}
    </div>
  );
}

/** What other members offered last. */
function NewStays({ stays }: { stays: OverviewData["newStays"] }) {
  const { t, i18n } = useTranslation(["dashboard", "stays"]);
  return (
    <section aria-labelledby="board-stays" data-testid="new-stays">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2
          className="font-semibold text-base text-foreground sm:text-lg"
          id="board-stays"
        >
          {t("newStays")}
        </h2>
        <Link
          className="inline-flex min-h-11 items-center font-medium text-primary text-sm underline underline-offset-2"
          to="/stays"
        >
          {t("stays:all")}
        </Link>
      </div>
      <ul className={LIST_CLASS}>
        {stays.map(({ id, kind, title, town, country_code }) => (
          <li key={id}>
            <Link
              className={ROW_CLASS}
              params={{ stayId: id }}
              to="/stays/$stayId"
            >
              <Bed
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">
                  {title}
                </span>
                <span className="block truncate text-muted-foreground text-sm">
                  {t(kind === "work" ? "stays:kinds.work" : "stays:kinds.free")}
                  {" · "}
                  {town}, {countryName(country_code, i18n.resolvedLanguage)}
                </span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const Waiting = () => (
  <div aria-hidden="true" className="space-y-4">
    <Skeleton className="h-28 w-full rounded-2xl" />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Skeleton className="h-52 w-full rounded-2xl" />
      <Skeleton className="h-52 w-full rounded-2xl" />
      <Skeleton className="hidden h-52 w-full rounded-2xl lg:block" />
    </div>
  </div>
);

function Board() {
  const { t } = useTranslation(["dashboard", "start", "translation"]);
  const { currentUser, isSessionReady } = useAuth();
  const { unreadCount } = useMessages();
  const me = currentUser?.id;
  const today = localToday();
  const { data, isError, refetch } = useQuery({
    queryKey: ["member-overview", me, today],
    queryFn: () =>
      loadOverviewData(me as string, today, {
        rentals: isFeatureEnabled("rentals"),
        rides: isFeatureEnabled("rides"),
        stays: isFeatureEnabled("stays"),
      }),
    enabled: isSessionReady && Boolean(me),
    // Things change on other pages; what was here before stays until it loads.
    staleTime: 0,
  });

  if (!((me && data) || isError)) {
    return <Waiting />;
  }

  const things = data && thingsOf(data.data, today);
  const hasThings =
    things && Object.values(things).some(({ total }) => total > 0);
  const todos = [
    ...(unreadCount > 0
      ? [
          {
            kind: "messages" as const,
            count: unreadCount,
            href: "/me/messages",
          },
        ]
      : []),
    ...(me && data ? todosOf(data.data, me, today) : []),
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {(isError || data?.incomplete) && (
        <Notice
          className="flex flex-wrap items-center gap-3"
          role="alert"
          tone="warning"
        >
          <p className="min-w-0 flex-1">{t("incomplete")}</p>
          <Button onClick={() => void refetch()} variant="outline">
            {t("translation:common.retry")}
          </Button>
        </Notice>
      )}
      {data && (hasThings || todos.length > 0) && (
        <section aria-labelledby="board-todo">
          <h2
            className="mb-2 font-semibold text-base text-foreground sm:mb-3 sm:text-lg"
            id="board-todo"
          >
            {t("todo.title")}
          </h2>
          {todos.length === 0 ? (
            <p className="rounded-2xl border border-border bg-card p-3 text-muted-foreground sm:p-4">
              {t("todo.nothing")}
            </p>
          ) : (
            <TodoList todos={todos} />
          )}
        </section>
      )}
      {hasThings && (
        <section aria-labelledby="board-mine">
          <h2
            className="mb-2 font-semibold text-base text-foreground sm:mb-3 sm:text-lg"
            id="board-mine"
          >
            {t("mine")}
          </h2>
          <Mine things={things} />
        </section>
      )}
      {data && !hasThings && !data.incomplete && (
        <div className="rounded-2xl border border-border bg-card p-6 text-center">
          <Backpack
            aria-hidden="true"
            className="mx-auto size-8 text-primary"
          />
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            {t("empty")}
          </p>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3 max-sm:[&>a]:h-auto max-sm:[&>a]:min-h-11 max-sm:[&>a]:whitespace-normal max-sm:[&>a]:px-2 max-sm:[&>a]:text-center">
        <Button asChild variant="outline">
          <Link to="/me/listings/create">{t("start:sell")}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/me/jobs/create">{t("offerJob")}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/me/travel/create">{t("start:plan")}</Link>
        </Button>
      </div>
      {data && data.data.newStays.length > 0 && (
        <NewStays stays={data.data.newStays} />
      )}
    </div>
  );
}

function TodoList({
  todos,
}: {
  todos: Parameters<typeof TodoRow>[0]["todo"][];
}) {
  const { t } = useTranslation("dashboard");
  const rest = todos.slice(TODOS_SHOWN);
  const row = (todo: (typeof todos)[number]) => (
    <TodoRow key={`${todo.kind} ${todo.href} ${todo.title}`} todo={todo} />
  );
  const list = "divide-y divide-border";
  return (
    <div className="overflow-hidden rounded-2xl border border-primary-line bg-card shadow-xs">
      <ul className={list}>{todos.slice(0, TODOS_SHOWN).map(row)}</ul>
      {rest.length > 0 && (
        <details className="border-border border-t">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 font-medium text-primary text-sm">
            {t("todo.more")}: {rest.length}
          </summary>
          <ul className={`${list} border-border border-t`}>{rest.map(row)}</ul>
        </details>
      )}
    </div>
  );
}

function Heading() {
  const { t } = useTranslation("dashboard");
  return (
    <h1 className="mb-3 font-semibold text-2xl text-foreground tracking-tight sm:mb-6 sm:text-3xl">
      {t("title")}
    </h1>
  );
}

/** The top of the home page for somebody signed in. */
export function MemberBoard() {
  useLayoutEffect(() => {
    removeBootScreen();
  }, []);

  return (
    <div
      className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8"
      data-testid="member-board"
    >
      <Suspense fallback={<Waiting />}>
        <Heading />
        <ProfileQuestion />
        <Board />
      </Suspense>
    </div>
  );
}
