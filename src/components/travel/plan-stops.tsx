import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Field, fieldClass } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { formatDay, formatMoney } from "@/pages/tools/format";
import {
  costTotals,
  deletePlanStop,
  movePlanStop,
  type PlanStop,
  planStops,
  type StopDraft,
  savePlanStop,
  tripProblem,
} from "@/services/travel/trip-service";
import { getAllCurrencies } from "@/utils/currency";

const REFRESH_MS = 30_000;
/** The database takes addresses a browser refuses; they must not break a plan. */
const hostOf = (link: string) =>
  URL.canParse(link) ? new URL(link).hostname : link;

const LINK_CLASS =
  "inline-flex min-h-11 items-center text-primary underline underline-offset-2";

const draftOf = (stop: PlanStop | undefined, currency: string): StopDraft => ({
  title: stop?.title ?? "",
  day: stop?.day ?? "",
  place: stop?.place ?? "",
  note: stop?.note ?? "",
  link: stop?.link ?? "",
  cost: stop?.cost?.toString() ?? "",
  currency: stop?.currency ?? currency,
});

const mapAddress = (place: string) =>
  `https://www.openstreetmap.org/search?query=${encodeURIComponent(place)}`;

function StopForm({
  planId,
  stop,
  current,
  currency,
  onDone,
}: {
  planId: string;
  /** The stop as it was when the form opened; none for a new one. */
  stop?: PlanStop;
  /** The stop as it is now. */
  current?: PlanStop;
  currency: string;
  onDone: () => void;
}) {
  const { t } = useTranslation("trips");
  const { t: tr } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(() => draftOf(stop, currency));
  // Sending a new one twice must not add it twice.
  const [id] = useState(() => stop?.id ?? crypto.randomUUID());
  const [version, setVersion] = useState(stop?.version ?? null);
  const save = useMutation({
    mutationFn: (seen: number | null) => savePlanStop(planId, id, seen, draft),
    onSuccess: onDone,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["trip", planId] }),
  });
  const set = (patch: Partial<StopDraft>) =>
    setDraft((previous) => ({ ...previous, ...patch }));
  const changed = Boolean(stop && current?.version !== version);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Shown below: from here on the member knows what they replace.
    const seen = changed && current ? current.version : version;
    setVersion(seen);
    save.mutate(seen);
  };
  const problem = save.isError ? tripProblem(save.error) : null;

  return (
    <form
      className="space-y-3 rounded-xl border border-border bg-muted p-4"
      onSubmit={submit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field help="trip.stopTitle" label={tr("travel.itinerary.title")}>
          <input
            className={fieldClass}
            maxLength={200}
            onChange={(event) => set({ title: event.target.value })}
            required
            value={draft.title}
          />
        </Field>
        <Field help="trip.stopDate" label={tr("travel.itinerary.date")}>
          <input
            className={fieldClass}
            onChange={(event) => set({ day: event.target.value })}
            type="date"
            value={draft.day}
          />
        </Field>
        <Field help="trip.stopPlace" label={tr("travel.itinerary.location")}>
          <input
            className={fieldClass}
            maxLength={200}
            onChange={(event) => set({ place: event.target.value })}
            value={draft.place}
          />
        </Field>
        <Field help="trip.stopLink" label={t("link")}>
          <input
            className={fieldClass}
            inputMode="url"
            maxLength={500}
            onChange={(event) => set({ link: event.target.value })}
            value={draft.link}
          />
        </Field>
        <Field help="trip.stopCost" label={t("cost")}>
          <input
            className={fieldClass}
            inputMode="decimal"
            max={99_999_999}
            min={0}
            onChange={(event) => set({ cost: event.target.value })}
            step="0.01"
            type="number"
            value={draft.cost}
          />
        </Field>
        <Field help="common.currency" label={t("currency")}>
          <NativeSelect
            onChange={(event) => set({ currency: event.target.value })}
            value={draft.currency}
          >
            {getAllCurrencies().map(({ code }) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field help="trip.stopNote" label={tr("travel.itinerary.note")}>
        <textarea
          className={fieldClass}
          maxLength={5000}
          onChange={(event) => set({ note: event.target.value })}
          rows={2}
          value={draft.note}
        />
      </Field>
      {changed ? (
        <p className="text-sm text-warning" role="alert">
          {current
            ? t("conflict", {
                now: [
                  current.title,
                  current.day,
                  current.place,
                  current.note,
                  current.link,
                  current.cost && `${current.cost} ${current.currency}`,
                ]
                  .filter(Boolean)
                  .join(" · "),
              })
            : t("gone")}
        </p>
      ) : (
        problem &&
        problem !== "conflict" && (
          <p className="text-danger text-sm" role="alert">
            {t(problem)}
          </p>
        )
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={changed && !current}
          loading={save.isPending}
          type="submit"
        >
          {tr("common.save")}
        </Button>
        <Button onClick={onDone} type="button" variant="outline">
          {tr("common.cancel")}
        </Button>
      </div>
    </form>
  );
}

/** Everybody on the plan sees the same list; it asks for news by itself. */
export function PlanStops({
  planId,
  canEdit,
  live,
}: {
  planId: string;
  canEdit: boolean;
  live: boolean;
}) {
  const { t } = useTranslation("trips");
  const { t: tr, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<PlanStop | "new" | null>(null);
  const [removing, setRemoving] = useState<PlanStop | null>(null);
  const {
    data: stops = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: ["trip", planId, "stops"],
    queryFn: () => planStops(planId),
    refetchInterval: live ? REFRESH_MS : false,
  });
  const settle = {
    onError: (error: unknown) => {
      const problem = tripProblem(error);
      toast.error(t(problem === "conflict" ? "gone" : problem));
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["trip", planId] }),
  };
  const move = useMutation({
    mutationFn: ({ id, up }: { id: string; up: boolean }) =>
      movePlanStop(id, up),
    ...settle,
  });
  const remove = useMutation({ mutationFn: deletePlanStop, ...settle });
  const currency = stops.findLast((stop) => stop.currency)?.currency ?? "EUR";
  const totals = costTotals(stops);
  const close = () => setEditing(null);

  if (isPending) {
    return <p className="text-muted-foreground">{tr("common.loading")}</p>;
  }
  if (isError) {
    return (
      <p className="text-danger" role="alert">
        {t("failed")}
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {stops.length === 0 && (
        <p className="text-muted-foreground">{tr("travel.detail.noItems")}</p>
      )}
      <ol className="space-y-3">
        {stops.map((stop, index) =>
          editing !== "new" && editing?.id === stop.id ? null : (
            <li
              className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-border p-3"
              data-testid="plan-stop"
              key={stop.id}
            >
              <div className="wrap-anywhere min-w-0 flex-1 basis-60">
                <h3 className="font-medium text-foreground">{stop.title}</h3>
                <p className="text-muted-foreground text-sm">
                  {[
                    stop.day && formatDay(stop.day, locale),
                    stop.place,
                    stop.cost !== null &&
                      stop.currency &&
                      formatMoney(Number(stop.cost), stop.currency, locale),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {stop.note && (
                  <p className="whitespace-pre-line text-foreground text-sm">
                    {stop.note}
                  </p>
                )}
                {(stop.place || stop.link) && (
                  <p className="flex flex-wrap gap-x-4 text-sm">
                    {stop.place && (
                      <a
                        className={LINK_CLASS}
                        href={mapAddress(stop.place)}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {t("map")}
                      </a>
                    )}
                    {stop.link && (
                      <a
                        className={LINK_CLASS}
                        href={stop.link}
                        rel="noopener noreferrer nofollow"
                        target="_blank"
                      >
                        {hostOf(stop.link)}
                      </a>
                    )}
                  </p>
                )}
              </div>
              {canEdit && (
                <div className="flex">
                  <Button
                    aria-label={t("up", { title: stop.title })}
                    disabled={index === 0 || move.isPending}
                    onClick={() => move.mutate({ id: stop.id, up: true })}
                    size="icon"
                    variant="ghost"
                  >
                    <ArrowUp aria-hidden className="size-4" />
                  </Button>
                  <Button
                    aria-label={t("down", { title: stop.title })}
                    disabled={index === stops.length - 1 || move.isPending}
                    onClick={() => move.mutate({ id: stop.id, up: false })}
                    size="icon"
                    variant="ghost"
                  >
                    <ArrowDown aria-hidden className="size-4" />
                  </Button>
                  <Button
                    aria-label={`${tr("common.edit")}: ${stop.title}`}
                    onClick={() => setEditing(stop)}
                    size="icon"
                    variant="ghost"
                  >
                    <Pencil aria-hidden className="size-4" />
                  </Button>
                  <Button
                    aria-label={`${tr("common.delete")}: ${stop.title}`}
                    onClick={() => setRemoving(stop)}
                    size="icon"
                    variant="ghost"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </Button>
                </div>
              )}
            </li>
          )
        )}
      </ol>
      {totals.length > 0 && (
        <p className="font-medium text-foreground" data-testid="plan-total">
          {t("total", {
            sum: totals
              .map(([code, sum]) => formatMoney(sum, code, locale))
              .join(" + "),
          })}
        </p>
      )}
      {canEdit &&
        (editing ? (
          <StopForm
            currency={currency}
            current={
              editing === "new"
                ? undefined
                : stops.find(({ id }) => id === editing.id)
            }
            key={editing === "new" ? "new" : editing.id}
            onDone={close}
            planId={planId}
            stop={editing === "new" ? undefined : editing}
          />
        ) : (
          <Button onClick={() => setEditing("new")}>{t("add")}</Button>
        ))}
      <ConfirmDialog
        confirmLabel={tr("common.delete")}
        description={removing?.title ?? ""}
        onConfirm={() => removing && remove.mutate(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        open={removing !== null}
        title={t("deleteStop")}
        variant="destructive"
      />
    </div>
  );
}
