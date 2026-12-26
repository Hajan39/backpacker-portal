import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import {
  Field,
  fieldClass,
  MessageButton,
  SafetyNote,
} from "@/components/meet/meet-ui";
import { RentalPhotos } from "@/components/rentals/rental-photos";
import {
  cardClass,
  ErrorText,
  RentalDays,
  StatusText,
  usePerson,
  useRentalChange,
  useRentalTexts,
} from "@/components/rentals/rental-ui";
import { RateDeals } from "@/components/reviews/rate-deals";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { MemberAvatar } from "@/components/user/member-avatar";
import { useAuth } from "@/contexts/auth/auth-context";
import { localToday } from "@/services/rentals/rental-days";
import {
  advanceRental,
  answerRental,
  cancelRental,
  changeRentalDays,
  getBusyDays,
  getRental,
  getRentalOffer,
  type Rental,
  type RentalEvent,
  saveHandoverNote,
} from "@/services/rentals/rentals-service";

const PHOTO_STATES = ["approved", "active", "returned", "completed"];

type Step = {
  label: string;
  title?: string;
  text: string;
  run: () => Promise<unknown>;
  variant?: "default" | "outline" | "destructive";
};

/** Steps that cannot be taken back ask first. */
function Steps({ steps }: { steps: Step[] }) {
  const { t } = useTranslation("rentals");
  const { busy, error, run } = useRentalChange();
  const [asking, setAsking] = useState<Step>();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {steps.map((step) => (
          <Button
            disabled={busy}
            key={step.label}
            onClick={() => setAsking(step)}
            variant={step.variant}
          >
            {step.label}
          </Button>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
      <ConfirmDialog
        cancelLabel={t("translation:common.back")}
        confirmLabel={asking?.label}
        description={asking?.text}
        onConfirm={() => asking && void run(asking.run)}
        onOpenChange={(open) => !open && setAsking(undefined)}
        open={asking !== undefined}
        title={asking?.title ?? asking?.label ?? ""}
        variant={asking?.variant === "destructive" ? "destructive" : "default"}
      />
    </div>
  );
}

function AnswerRequest({ rental }: { rental: Rental }) {
  const { t } = useTranslation("rentals");
  const { busy, error, run } = useRentalChange();
  const [note, setNote] = useState("");
  const [declining, setDeclining] = useState(false);
  return (
    <section className={cardClass}>
      <Field hint={t("detail.handoverHint")} label={t("detail.handover")}>
        <textarea
          className={fieldClass}
          maxLength={500}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          value={note}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-3">
        <Button
          disabled={busy}
          onClick={() => void run(() => answerRental(rental, true, note))}
        >
          {t("detail.approve")}
        </Button>
        <Button
          disabled={busy}
          onClick={() => setDeclining(true)}
          variant="outline"
        >
          {t("detail.decline")}
        </Button>
      </div>
      <ConfirmDialog
        cancelLabel={t("translation:common.back")}
        confirmLabel={t("detail.decline")}
        onConfirm={() => void run(() => answerRental(rental, false))}
        onOpenChange={setDeclining}
        open={declining}
        title={t("detail.declineQuestion")}
        variant="destructive"
      />
    </section>
  );
}

function ChangeDays({ rental }: { rental: Rental }) {
  const { t } = useTranslation("rentals");
  const { busy, error, run } = useRentalChange();
  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState(rental.first_day);
  const [last, setLast] = useState(rental.last_day);
  const listingId = rental.listing_id;
  const { data } = useQuery({
    queryKey: ["rentals", "change", listingId],
    queryFn: async () => {
      const [offer, taken] = await Promise.all([
        getRentalOffer(listingId as string),
        getBusyDays(listingId as string),
      ]);
      return { offer, taken };
    },
    enabled: open && listingId !== null,
  });
  const offer = data?.offer;
  return (
    <section className={cardClass}>
      <Button
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        variant="outline"
      >
        {t("detail.changeDays")}
      </Button>
      {open && data && !offer?.active && (
        <ErrorText>{t("errors.rental_closed")}</ErrorText>
      )}
      {open && offer?.active && (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() =>
              changeRentalDays(rental.id, first, last, offer)
            ).then((done) => done && setOpen(false));
          }}
        >
          <p className="text-foreground text-sm">{t("detail.changeHint")}</p>
          <RentalDays
            first={first}
            last={last}
            offer={offer}
            onChange={(from, to) => {
              setFirst(from);
              setLast(to);
            }}
            taken={data?.taken ?? []}
          />
          <ErrorText>{error}</ErrorText>
          <Button loading={busy} type="submit">
            {t("detail.changeDays")}
          </Button>
        </form>
      )}
    </section>
  );
}

function Handover({ rental, isOwner }: { rental: Rental; isOwner: boolean }) {
  const { t } = useTranslation("rentals");
  const { busy, error, run } = useRentalChange();
  const [note, setNote] = useState(rental.handover_note ?? "");
  return (
    <section className={cardClass} data-testid="rental-handover">
      <h2 className="font-semibold text-foreground text-xl">
        {t("detail.handover")}
      </h2>
      {isOwner ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => saveHandoverNote(rental.id, note));
          }}
        >
          <Field hint={t("detail.handoverHint")} label={t("detail.handover")}>
            <textarea
              className={fieldClass}
              maxLength={500}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              value={note}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button loading={busy} type="submit" variant="outline">
            {t("detail.saveHandover")}
          </Button>
        </form>
      ) : (
        <p className="whitespace-pre-line break-words text-foreground">
          {rental.handover_note ?? t("detail.handoverNone")}
        </p>
      )}
    </section>
  );
}

function Timeline({
  events,
  names,
}: {
  events: RentalEvent[];
  names: Record<string, string>;
}) {
  const { t, i18n } = useTranslation("rentals");
  return (
    <section className={cardClass}>
      <h2 className="font-semibold text-foreground text-xl">
        {t("events.title")}
      </h2>
      <ol className="space-y-2">
        {events.map((event) => (
          <li className="text-foreground" key={event.id}>
            <span className="font-medium">{t(`events.${event.action}`)}</span>{" "}
            <span className="text-muted-foreground text-sm">
              {event.actor_id === null
                ? t("events.site")
                : (names[event.actor_id] ?? t("detail.gone"))}
              {", "}
              <time dateTime={event.created_at}>
                {new Date(event.created_at).toLocaleString(
                  i18n.resolvedLanguage,
                  { dateStyle: "medium", timeStyle: "short" }
                )}
              </time>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-sm">{name}</dt>
      <dd className="break-words text-foreground">{children}</dd>
    </div>
  );
}

function Detail({
  rental,
  events,
  userId,
}: {
  rental: Rental;
  events: RentalEvent[];
  userId: string;
}) {
  const { t } = useTranslation("rentals");
  const texts = useRentalTexts();
  const isOwner = rental.owner_id === userId;
  const otherId = isOwner ? rental.borrower_id : rental.owner_id;
  const other = usePerson(otherId);
  const otherName =
    otherId === null
      ? t("detail.gone")
      : other?.display_name || other?.name || "…";
  const names = {
    [userId]: t("events.you"),
    ...(otherId && { [otherId]: otherName }),
  };
  const { status } = rental;

  const cancel: Step = {
    label: t("detail.cancel"),
    title: t("detail.cancelTitle"),
    text: t("detail.cancelText"),
    run: () => cancelRental(rental.id),
    variant: "destructive",
  };
  const steps: Step[] = [];
  if (isOwner) {
    if (status === "approved" && rental.first_day <= localToday()) {
      steps.push({
        label: t("detail.handOver"),
        title: t("detail.handOverTitle"),
        text: t("detail.handOverText"),
        run: () => advanceRental(rental.id, "active"),
      });
    }
    if (status === "active" || status === "returned") {
      steps.push({
        label: t("detail.complete"),
        text: t("detail.completeText"),
        run: () => advanceRental(rental.id, "completed"),
      });
    }
  } else if (status === "active") {
    steps.push({
      label: t("detail.return"),
      text: t("detail.returnText"),
      run: () => advanceRental(rental.id, "returned"),
    });
  }
  if (status === "approved" || (status === "pending" && !isOwner)) {
    steps.push(cancel);
  }

  return (
    <>
      <section className={cardClass}>
        <p className="text-lg">
          <StatusText rental={rental} />
        </p>
        <dl className="grid gap-4 sm:grid-cols-2">
          <Fact name={t("detail.dates")}>{texts.days(rental)}</Fact>
          <Fact name={t("detail.price")}>
            {rental.price_per_day > 0
              ? `${texts.money(rental.total_price, rental.currency)} (${texts.perDay(rental)})`
              : t("free")}
          </Fact>
          <Fact name={t("deposit")}>{texts.deposit(rental)}</Fact>
          <Fact name={t(isOwner ? "detail.borrower" : "detail.owner")}>
            <span className="flex items-center gap-3">
              <MemberAvatar
                name={other?.display_name || other?.name}
                photo={other?.profile_picture}
              />
              {otherId ? (
                <Link
                  className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-2"
                  params={{ uid: otherId }}
                  to="/users/$uid"
                >
                  {otherName}
                </Link>
              ) : (
                otherName
              )}
            </span>
          </Fact>
        </dl>
        <p className="text-muted-foreground text-sm">{t("detail.unpaid")}</p>
        {rental.conditions && (
          <div>
            <h2 className="font-semibold text-foreground">{t("conditions")}</h2>
            <p className="whitespace-pre-line break-words text-foreground">
              {rental.conditions}
            </p>
          </div>
        )}
        {rental.message && (
          <div>
            <h2 className="font-semibold text-foreground">
              {t("detail.message")}
            </h2>
            <p className="whitespace-pre-line break-words text-foreground">
              {rental.message}
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4">
          {otherId && <MessageButton memberId={otherId} />}
          {rental.listing_id && (
            <Link
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
              params={{ listingId: rental.listing_id }}
              to="/marketplace/listings/$listingId"
            >
              {t("detail.item")}
            </Link>
          )}
        </div>
        {steps.length > 0 && <Steps steps={steps} />}
      </section>
      {isOwner && status === "pending" && <AnswerRequest rental={rental} />}
      {!isOwner && status === "pending" && (
        <ChangeDays
          key={`${rental.first_day}${rental.last_day}`}
          rental={rental}
        />
      )}
      {(status === "approved" || status === "active") && (
        <>
          <SafetyNote>{t("safety")}</SafetyNote>
          <Handover isOwner={isOwner} rental={rental} />
        </>
      )}
      {PHOTO_STATES.includes(status) && (
        <RentalPhotos names={names} rental={rental} userId={userId} />
      )}
      <Timeline events={events} names={names} />
    </>
  );
}

const RentalDetailPage: React.FC = () => {
  const { t } = useTranslation("rentals");
  const { rentalId } = useParams({ from: "/me/rentals/$rentalId" });
  const { currentUser } = useAuth();
  const userId = currentUser?.id;
  const query = useQuery({
    queryKey: ["rentals", "detail", rentalId, userId],
    queryFn: () => getRental(rentalId),
    enabled: Boolean(userId),
  });

  let content = (
    <div className="flex justify-center py-12">
      <LoadingSpinner size="lg" />
    </div>
  );
  if (query.data && userId) {
    content = <Detail {...query.data} userId={userId} />;
  } else if (query.isError) {
    content = (
      <div className="text-center">
        <p className="mb-3 text-danger" role="alert">
          {t("loadError")}
        </p>
        <Button onClick={() => void query.refetch()} variant="outline">
          {t("translation:common.retry")}
        </Button>
      </div>
    );
  } else if (query.data === null) {
    content = <p className="text-center text-foreground">{t("notFound")}</p>;
  }
  const title = query.data?.rental.title ?? t("borrow");

  return (
    <PageLayout title={title}>
      <SEOHead description={t("subtitle")} noIndex title={title} />
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
          search={{ tab: "rentals" } as never}
          to="/me/listings"
        >
          {t("all")}
        </Link>
        <RateDeals contextId={rentalId} />
        {content}
      </div>
    </PageLayout>
  );
};

export default RentalDetailPage;
