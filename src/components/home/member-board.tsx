import { useQuery } from "@tanstack/react-query";
import { Link, type LinkProps } from "@tanstack/react-router";
import {
  Backpack,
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
import { StatusText } from "@/components/rentals/rental-ui";
import { Button } from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth/auth-context";
import { useMessages } from "@/contexts/messages/messages-context";
import { localToday } from "@/services/rentals/rental-days";
import {
  loadOverviewData,
  type Things,
  type Todo,
  type TodoKind,
  thingsOf,
  todosOf,
} from "@/services/user/member-overview";
import { isFeatureEnabled } from "@/settings/features";
import { removeBootScreen } from "@/utils/boot-screen";
import { formatPrice } from "@/utils/currency";
import { isJobExpired } from "@/utils/job-expiry";
import { formatDay } from "@/utils/local-date";

const TODO_ICONS: Record<TodoKind | "messages", LucideIcon> = {
  messages: MessageCircle,
  handover: Handshake,
  rental: Tent,
  offers: Tag,
  counter: Tag,
  applicants: FileText,
  seats: Users,
  ending: CalendarClock,
  rate: Star,
};
const TODOS_SHOWN = 6;

const LINK_CLASS =
  "inline-flex min-h-11 items-center font-medium text-primary text-sm underline underline-offset-2";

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
        className="focus-visible:-outline-offset-2 flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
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

type CardProps = {
  id: keyof Things;
  Icon: LucideIcon;
  title: string;
  total: number;
  to: LinkProps["to"];
  search?: { tab: string };
  children: ReactNode;
};

function Card({ id, Icon, title, total, to, search, children }: CardProps) {
  const { t } = useTranslation("dashboard");
  return (
    <section
      aria-labelledby={`mine-${id}`}
      className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
      data-testid={`mine-${id}`}
    >
      <h3
        className="flex items-center gap-2 font-sans font-semibold text-foreground text-lg"
        id={`mine-${id}`}
      >
        <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1 break-words">{title}</span>
        <span className="font-normal text-muted-foreground text-sm">
          {total}
        </span>
      </h3>
      <ul className="mt-2 flex-1 divide-y divide-border">{children}</ul>
      <Link
        aria-label={`${t("showAll")}: ${title}`}
        className={LINK_CLASS}
        search={search as never}
        to={to}
      >
        {t("showAll")}
      </Link>
    </section>
  );
}

function Row({
  href,
  title,
  note,
}: {
  /** Missing when the page behind it is gone. */
  href?: string;
  title: string;
  note: ReactNode;
}) {
  return (
    <li className="py-1">
      {href ? (
        <Link
          className="flex min-h-11 items-center break-words font-medium text-foreground hover:text-primary hover:underline"
          to={href as "/"}
        >
          <span className="line-clamp-2">{title}</span>
        </Link>
      ) : (
        <p className="flex min-h-11 items-center font-medium text-foreground">
          {title}
        </p>
      )}
      <p className="pb-2 text-muted-foreground text-sm">{note}</p>
    </li>
  );
}

function Cards({ things }: { things: Things }) {
  const { t, i18n } = useTranslation(["translation", "rides"]);
  const language = i18n.resolvedLanguage;
  const { applications, jobs, listings, offersMade, rentals, rides, plans } =
    things;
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
  const jobNote = (validUntil: string | null) => {
    if (!validUntil) {
      return null;
    }
    const date = formatDay(validUntil, language);
    return isJobExpired({ valid_until: validUntil })
      ? t("jobs.my.expired", { date })
      : t("jobs.my.validUntil", { date });
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {applications.total > 0 && (
        <Card
          Icon={FileText}
          id="applications"
          title={t("applications.myApplications.title")}
          to="/me/applications"
          total={applications.total}
        >
          {applications.shown.map(({ id, job, status }) => (
            <Row
              href={job ? `/marketplace/jobs/${job.id}` : undefined}
              key={id}
              note={[job?.company, answer(status)].filter(Boolean).join(" · ")}
              title={job?.title ?? t("common.unknown")}
            />
          ))}
        </Card>
      )}
      {jobs.total > 0 && (
        <Card
          Icon={Briefcase}
          id="jobs"
          title={t("jobs.my.menu")}
          to="/me/jobs"
          total={jobs.total}
        >
          {jobs.shown.map((job) => (
            <Row
              href={`/me/jobs/${job.id}`}
              key={job.id}
              note={jobNote(job.valid_until) ?? job.company}
              title={job.title}
            />
          ))}
        </Card>
      )}
      {listings.total > 0 && (
        <Card
          Icon={Package}
          id="listings"
          title={t("navigation.myListings")}
          to="/me/listings"
          total={listings.total}
        >
          {listings.shown.map((listing) => (
            <Row
              href={`/me/listings/${listing.id}`}
              key={listing.id}
              note={listingStatus(listing.status)}
              title={listing.title}
            />
          ))}
        </Card>
      )}
      {offersMade.total > 0 && (
        <Card
          Icon={Tag}
          id="offersMade"
          search={{ tab: "offers" }}
          title={t("dashboard:offersMade")}
          to="/me/listings"
          total={offersMade.total}
        >
          {offersMade.shown.map((offer) => (
            <Row
              // Sold to somebody else, it cannot be opened any more.
              href={
                offer.listing
                  ? `/marketplace/listings/${offer.listing_id}`
                  : undefined
              }
              key={offer.id}
              note={`${formatPrice(offer.offered_price, offer.currency, language)} · ${answer(offer.status)}`}
              title={
                offer.listing?.title ?? t("listings.offers.unknownListing")
              }
            />
          ))}
        </Card>
      )}
      {rentals.total > 0 && (
        <Card
          Icon={Tent}
          id="rentals"
          search={{ tab: "rentals" }}
          title={t("listings.rental.tab")}
          to="/me/listings"
          total={rentals.total}
        >
          {rentals.shown.map((rental) => (
            <Row
              href={`/me/rentals/${rental.id}`}
              key={rental.id}
              note={
                <>
                  {formatDay(rental.first_day, language)} –{" "}
                  {formatDay(rental.last_day, language)}
                  {" · "}
                  <StatusText rental={rental} />
                </>
              }
              title={rental.title}
            />
          ))}
        </Card>
      )}
      {rides.total > 0 && (
        <Card
          Icon={Car}
          id="rides"
          title={t("areaLinks.rides")}
          to="/rides"
          total={rides.total}
        >
          {rides.shown.map(({ ride, status }) => (
            <Row
              href={`/rides/${ride.id}`}
              key={ride.id}
              note={[
                formatDay(ride.departure_date, language),
                status && t(`rides:status.${status as "pending"}`),
              ]
                .filter(Boolean)
                .join(" · ")}
              title={`${ride.from_town} → ${ride.to_town}`}
            />
          ))}
        </Card>
      )}
      {plans.total > 0 && (
        <Card
          Icon={MapIcon}
          id="plans"
          title={t("navigation.myTravelPlans")}
          to="/me/travel"
          total={plans.total}
        >
          {plans.shown.map((plan) => (
            <Row
              href={`/travel/${plan.id}`}
              key={plan.id}
              note={[plan.start_date, plan.end_date]
                .filter((day) => day !== null)
                .map((day) => formatDay(day, language))
                .join(" – ")}
              title={plan.title}
            />
          ))}
        </Card>
      )}
    </div>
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
    <div className="space-y-6">
      {(isError || data?.incomplete) && (
        <div
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-warning-line bg-warning-soft p-4 text-warning"
          role="alert"
        >
          <p className="min-w-0 flex-1">{t("incomplete")}</p>
          <Button onClick={() => void refetch()} variant="outline">
            {t("translation:common.retry")}
          </Button>
        </div>
      )}
      {data && (hasThings || todos.length > 0) && (
        <section aria-labelledby="board-todo">
          <h2
            className="mb-3 font-sans font-semibold text-foreground text-xl"
            id="board-todo"
          >
            {t("todo.title")}
          </h2>
          {todos.length === 0 ? (
            <p className="rounded-2xl border border-border bg-card p-4 text-muted-foreground">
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
            className="mb-3 font-sans font-semibold text-foreground text-xl"
            id="board-mine"
          >
            {t("mine")}
          </h2>
          <Cards things={things} />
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
      <div className="flex flex-wrap gap-3">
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
    <div className="overflow-hidden rounded-2xl border border-primary-line bg-card shadow-sm">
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
    <h1 className="mb-6 font-bold text-3xl text-foreground tracking-tight sm:text-4xl">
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
      className="mx-auto max-w-5xl px-4 pt-8 pb-8 sm:px-6"
      data-testid="member-board"
    >
      <Suspense fallback={<Waiting />}>
        <Heading />
        <Board />
      </Suspense>
    </div>
  );
}
