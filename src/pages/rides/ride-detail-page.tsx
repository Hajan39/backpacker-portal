import { useAuth } from "@contexts/auth/auth-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { ConfirmDialog } from "@ui/confirm-dialog";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { OthersOnly, OwnerBar } from "@/components/common/owner-bar";
import { PageLayout } from "@/components/common/page-layout";
import {
  Field,
  fieldClass,
  MessageButton,
  SafetyNote,
  SignInNotice,
} from "@/components/meet/meet-ui";
import { RideFacts } from "@/components/meet/ride-summary";
import { SEOHead } from "@/components/seo/seo-head";
import { ReportButton } from "@/components/trust/report-button";
import { MemberAvatar } from "@/components/user/member-avatar";
import {
  answerRequest,
  cancelRide,
  getRide,
  type Ride,
  type RidePerson,
  type RideRequest,
  requestSeat,
  ridePeople,
  rideRequests,
  withdrawRequest,
} from "@/services/rides/rides-service";
import { dbErrorKey } from "@/utils/db-error";
import { earliestToday } from "@/utils/local-date";
import { shownName } from "@/utils/user-utils";

const ERRORS = [
  "ride_full",
  "ride_closed",
  "ride_own",
  "request_limit",
  "request_answered",
] as const;

/** Runs one change, says what went wrong and reloads either way. */
function useChange() {
  const { t } = useTranslation("rides");
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const run = async (change: () => Promise<void>) => {
    setBusy(true);
    try {
      await change();
    } catch (error) {
      toast.error(t(`errors.${dbErrorKey(error, ERRORS)}`));
    }
    await queryClient.invalidateQueries({ queryKey: ["rides"] });
    setBusy(false);
  };
  return { busy, run };
}

function Person({ id, person }: { id: string; person?: RidePerson }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 items-center gap-3">
      <MemberAvatar name={person?.name} photo={person?.picture} />
      <Link
        className="inline-flex min-h-11 min-w-0 items-center break-all font-semibold text-primary underline underline-offset-2"
        params={{ uid: id }}
        to="/users/$uid"
      >
        {shownName(t, person)}
      </Link>
    </div>
  );
}

type Props = {
  ride: Ride;
  requests: RideRequest[];
  people: Record<string, RidePerson>;
  userId: string;
};

function isOpen(ride: Ride) {
  return !ride.cancelled_at && ride.departure_date >= earliestToday();
}

function CancelRide({ rideId }: { rideId: string }) {
  const { t } = useTranslation("rides");
  const { busy, run } = useChange();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <Button
        disabled={busy}
        onClick={() => setConfirming(true)}
        variant="destructive"
      >
        {t("cancelRide")}
      </Button>
      <ConfirmDialog
        cancelLabel={t("translation:common.back")}
        confirmLabel={t("cancelRide")}
        description={t("cancelConfirm.text")}
        onConfirm={() => void run(() => cancelRide(rideId))}
        onOpenChange={setConfirming}
        open={confirming}
        title={t("cancelConfirm.title")}
        variant="destructive"
      />
    </>
  );
}

function DriverSide({ ride, requests, people }: Props) {
  const { t } = useTranslation("rides");
  const { busy, run } = useChange();
  const open = isOpen(ride);

  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-foreground text-xl">{t("requests")}</h2>
      {requests.length === 0 && (
        <p className="text-muted-foreground">{t("noRequestsYet")}</p>
      )}
      <ul className="space-y-3">
        {requests.map((request) => (
          <li
            className="space-y-2 rounded-2xl border border-border bg-card p-4"
            data-testid="ride-request"
            key={request.id}
          >
            <Person id={request.member_id} person={people[request.member_id]} />
            <p className="text-foreground">
              {t("seatCount", { count: request.seats })} ·{" "}
              <span className="font-medium">
                {t(`status.${request.status}`)}
              </span>
            </p>
            {request.message && (
              <p className="whitespace-pre-line break-words text-foreground text-sm">
                {request.message}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              {open && request.status === "pending" && (
                <>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void run(() => answerRequest(request.id, true))
                    }
                  >
                    {t("accept")}
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void run(() => answerRequest(request.id, false))
                    }
                    variant="outline"
                  >
                    {t("decline")}
                  </Button>
                </>
              )}
              <MessageButton memberId={request.member_id} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PassengerSide({ ride, requests, userId }: Props) {
  const { t } = useTranslation("rides");
  const { busy, run } = useChange();
  const [confirming, setConfirming] = useState(false);
  const request = requests.find((r) => r.member_id === userId);
  const upcoming = ride.departure_date >= earliestToday();
  const free = ride.seats - ride.seats_taken;

  if (request) {
    return (
      <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="font-semibold text-foreground text-xl">
          {t("yourRequest")}
        </h2>
        <p className="text-foreground">
          {t("seatCount", { count: request.seats })} ·{" "}
          <span className="font-medium" data-testid="request-status">
            {t(`status.${request.status}`)}
          </span>
        </p>
        {upcoming &&
          (request.status === "pending" || request.status === "accepted") && (
            <>
              <Button
                disabled={busy}
                onClick={() => setConfirming(true)}
                variant="outline"
              >
                {t("withdraw")}
              </Button>
              <ConfirmDialog
                cancelLabel={t("translation:common.back")}
                confirmLabel={t("withdraw")}
                description={t("withdrawConfirm.text")}
                onConfirm={() => void run(() => withdrawRequest(request.id))}
                onOpenChange={setConfirming}
                open={confirming}
                title={t("withdrawConfirm.title")}
              />
            </>
          )}
      </section>
    );
  }

  if (ride.cancelled_at || !upcoming) {
    return null;
  }
  if (free <= 0) {
    return <p className="font-medium text-foreground">{t("full")}</p>;
  }

  const ask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(() =>
      requestSeat({
        ride_id: ride.id,
        member_id: userId,
        seats: Number(form.get("seats")),
        message: String(form.get("message") ?? "").trim() || null,
      })
    );
  };

  return (
    <form
      className="space-y-4 rounded-2xl border border-border bg-card p-4"
      onSubmit={ask}
    >
      <h2 className="font-semibold text-foreground text-xl">{t("askTitle")}</h2>
      <Field help="ride.askSeats" label={t("seats")}>
        <input
          className={fieldClass}
          defaultValue={1}
          max={free}
          min={1}
          name="seats"
          required
          type="number"
        />
      </Field>
      <Field help="ride.askMessage" label={t("message")}>
        <textarea
          className={fieldClass}
          maxLength={500}
          name="message"
          rows={3}
        />
      </Field>
      <Button loading={busy} type="submit">
        {t("send")}
      </Button>
    </form>
  );
}

function Detail({ rideId, userId }: { rideId: string; userId: string }) {
  const { t } = useTranslation("rides");
  const query = useQuery({
    queryKey: ["rides", "detail", rideId, userId],
    queryFn: async () => {
      const ride = await getRide(rideId);
      if (!ride) {
        return null;
      }
      const [requests, people] = await Promise.all([
        rideRequests(ride.id),
        ridePeople([ride.id]),
      ]);
      return { ride, requests, people };
    },
  });

  if (query.isPending) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  if (query.isError && query.data === undefined) {
    return (
      <LoadFailed onRetry={() => void query.refetch()} text={t("loadError")} />
    );
  }
  if (!query.data) {
    return <p className="text-center text-foreground">{t("notFound")}</p>;
  }

  const { ride } = query.data;
  const driving = ride.driver_id === userId;
  const props = { ...query.data, userId };
  return (
    <>
      {driving && (
        <>
          {/* Who asked is for the driver only, so it stands above the bar. */}
          <DriverSide {...props} />
          <OwnerBar visible={isOpen(ride)}>
            {isOpen(ride) && <CancelRide rideId={ride.id} />}
          </OwnerBar>
        </>
      )}
      <section className="space-y-2 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 className="break-words font-semibold text-2xl text-foreground">
          {ride.from_town} → {ride.to_town}
        </h2>
        <RideFacts ride={ride} />
        {ride.note && (
          <p className="whitespace-pre-line break-words text-foreground">
            {ride.note}
          </p>
        )}
        <p className="pt-2 font-medium text-muted-foreground text-sm">
          {t("driver")}
        </p>
        <Person
          id={ride.driver_id}
          person={query.data.people[ride.driver_id]}
        />
        <div className="flex flex-wrap items-center gap-4">
          <OthersOnly preview={driving}>
            <MessageButton memberId={ride.driver_id} />
          </OthersOnly>
          {!driving && <ReportButton id={ride.id} type="ride" />}
        </div>
      </section>
      <OthersOnly preview={driving}>
        <PassengerSide {...props} />
      </OthersOnly>
    </>
  );
}

const RideDetailPage: React.FC = () => {
  const { rideId } = useParams({ from: "/rides/$rideId" });
  const { t } = useTranslation("rides");
  const { currentUser, isSessionReady } = useAuth();

  let content = (
    <div className="flex justify-center py-12">
      <LoadingSpinner size="lg" />
    </div>
  );
  if (isSessionReady) {
    content = currentUser ? (
      <Detail rideId={rideId} userId={currentUser.id} />
    ) : (
      <SignInNotice
        button={t("signIn")}
        next={`/rides/${rideId}`}
        text={t("signedOut")}
      />
    );
  }

  return (
    <PageLayout title={t("title")}>
      <SEOHead description={t("subtitle")} noIndex title={t("title")} />
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
          to="/rides"
        >
          {t("allRides")}
        </Link>
        {content}
        <SafetyNote>{t("safety")}</SafetyNote>
      </div>
    </PageLayout>
  );
};

export default RideDetailPage;
