import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { LoadFailed } from "@/components/common/load-failed";
import { Field } from "@/components/meet/meet-ui";
import { RideFacts } from "@/components/meet/ride-summary";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { type RideSearch, searchRides } from "@/services/rides/rides-service";
import {
  type PlanRide,
  planRides,
  type RideOnPlan,
  setPlanRide,
} from "@/services/travel/trip-rides";
import { tripProblem } from "@/services/travel/trip-service";
import { earliestToday } from "@/utils/local-date";

const routeOf = (ride: Pick<RideOnPlan, "from_town" | "to_town">) =>
  `${ride.from_town} → ${ride.to_town}`;

function RidePicker({
  taken,
  startDate,
  busy,
  onAdd,
}: {
  taken: string[];
  startDate: string | null;
  busy: boolean;
  onAdd: (rideId: string) => void;
}) {
  const { t } = useTranslation(["trips", "rides", "translation"]);
  const today = earliestToday();
  const [search, setSearch] = useState<RideSearch>({
    from: "",
    to: "",
    date: startDate && startDate > today ? startDate : today,
  });
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["rides", "search", search],
    queryFn: () => searchRides(search),
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setSearch({ from: text("from"), to: text("to"), date: text("date") });
  };

  return (
    <div className="min-w-0 space-y-4">
      <form className="grid grid-cols-2 items-end gap-3" onSubmit={submit}>
        <Field label={t("rides:fromTown")}>
          <Input maxLength={80} name="from" />
        </Field>
        <Field label={t("rides:toTown")}>
          <Input maxLength={80} name="to" />
        </Field>
        <Field label={t("rides:onOrAfter")}>
          <Input
            defaultValue={search.date}
            min={today}
            name="date"
            type="date"
          />
        </Field>
        <Button type="submit" variant="outline">
          {t("rides:search")}
        </Button>
      </form>
      {isPending && (
        <p className="text-muted-foreground">
          {t("translation:common.loading")}
        </p>
      )}
      {isError && <LoadFailed onRetry={() => void refetch()} />}
      {data?.length === 0 && (
        <p className="text-muted-foreground">{t("rides:noneFound")}</p>
      )}
      <ul className="divide-y divide-border">
        {data?.map((ride) => (
          <li
            className="flex flex-wrap items-center justify-between gap-2 py-3"
            data-testid="ride-to-pick"
            key={ride.id}
          >
            <div className="min-w-0 flex-1 basis-48 text-sm">
              <h3 className="wrap-anywhere font-medium text-foreground">
                {routeOf(ride)}
              </h3>
              <RideFacts ride={ride} />
            </div>
            {taken.includes(ride.id) ? (
              <span className="text-muted-foreground text-sm">
                {t("ride.added")}
              </span>
            ) : (
              <Button
                aria-label={`${t("translation:common.add")}: ${routeOf(ride)}`}
                disabled={busy}
                onClick={() => onAdd(ride.id)}
                variant="outline"
              >
                {t("translation:common.add")}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RideRow({
  row: { ride_id, in_links, ride },
  canEdit,
  busy,
  onChange,
}: {
  row: PlanRide;
  canEdit: boolean;
  busy: boolean;
  /** Null takes the ride off the plan. */
  onChange: (inLinks: boolean | null) => void;
}) {
  const { t } = useTranslation("trips");
  const over = ride !== null && ride.departure_date < earliestToday();
  const open = ride !== null && !over && !ride.cancelled_at;
  return (
    <li className="space-y-2 py-3" data-testid="plan-ride">
      <div className="flex items-start justify-between gap-2">
        {ride ? (
          <div className="min-w-0 text-sm">
            <h3>
              <Link
                className="wrap-anywhere inline-flex min-h-11 items-center font-medium text-base text-primary underline underline-offset-2"
                params={{ rideId: ride.id }}
                to="/rides/$rideId"
              >
                {routeOf(ride)}
              </Link>
            </h3>
            <RideFacts ride={ride} />
            {over && <p className="text-muted-foreground">{t("ride.over")}</p>}
          </div>
        ) : (
          <p className="py-2 text-muted-foreground">{t("ride.gone")}</p>
        )}
        {canEdit && (
          <Button
            aria-label={t("ride.remove", {
              route: ride ? routeOf(ride) : t("ride.gone"),
            })}
            disabled={busy}
            onClick={() => onChange(null)}
            size="icon"
            variant="ghost"
          >
            <X aria-hidden className="size-4" />
          </Button>
        )}
      </div>
      {canEdit && open && (
        <div className="flex min-h-11 items-center gap-3">
          <Switch
            checked={in_links}
            disabled={busy}
            id={`ride-${ride_id}`}
            onCheckedChange={onChange}
          />
          <Label htmlFor={`ride-${ride_id}`}>{t("ride.inLinks")}</Label>
        </div>
      )}
    </li>
  );
}

/** Rides that belong to the trip, always as the driver has them now. */
export function PlanRides({
  planId,
  startDate,
  canEdit,
}: {
  planId: string;
  startDate: string | null;
  canEdit: boolean;
}) {
  const { t } = useTranslation(["trips", "rides", "translation"]);
  const queryClient = useQueryClient();
  const [picking, setPicking] = useState(false);
  const {
    data: rows,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["trip", planId, "rides"],
    queryFn: () => planRides(planId),
    // The driver changes them, not the people on the plan.
    staleTime: 0,
  });
  const change = useMutation({
    mutationFn: ({
      rideId,
      inLinks,
    }: {
      rideId: string;
      inLinks: boolean | null;
    }) => setPlanRide(planId, rideId, inLinks),
    onError: (error) => toast.error(t(tripProblem(error))),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["trip", planId] }),
  });

  if (isPending) {
    return (
      <p className="text-muted-foreground">{t("translation:common.loading")}</p>
    );
  }
  if (isError) {
    return <LoadFailed onRetry={() => void refetch()} />;
  }
  return (
    <div className="space-y-3">
      {rows.length === 0 ? (
        <p className="text-muted-foreground">
          {t(canEdit ? "ride.none" : "rides:noneFound")}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-border">
            {rows.map((row) => (
              <RideRow
                busy={change.isPending}
                canEdit={canEdit}
                key={row.ride_id}
                onChange={(inLinks) =>
                  change.mutate({ rideId: row.ride_id, inLinks })
                }
                row={row}
              />
            ))}
          </ul>
          <p className="text-muted-foreground text-sm">
            {t("rides:contributionHint")} {t("ride.pay")}
          </p>
        </>
      )}
      {canEdit && (
        <Button onClick={() => setPicking(true)} variant="outline">
          {t("ride.add")}
        </Button>
      )}
      <Dialog onOpenChange={setPicking} open={picking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("ride.add")}</DialogTitle>
            <DialogDescription>
              {t("rides:contributionHint")} {t("ride.pay")}
            </DialogDescription>
          </DialogHeader>
          <RidePicker
            busy={change.isPending}
            onAdd={(rideId) => change.mutate({ rideId, inLinks: false })}
            startDate={startDate}
            taken={rows.map(({ ride_id }) => ride_id)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
