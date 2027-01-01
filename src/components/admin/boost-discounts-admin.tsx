/** Discounts from promotion, for everybody or with a code: docs/boost.md. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  addBoostDiscount,
  type BoostDiscount,
  endBoostDiscount,
  getBoostDiscounts,
  isDiscountOver,
} from "@/services/boost/boost-prices";
import type { BoostKind } from "@/services/boost/boost-service";
import { ListState } from "./admin-page";
import { czechDate, problemOf } from "./admin-texts";
import { GOODS } from "./boost-prices-admin";
import { Field } from "./field";

const EMPTY = { percent: "", code: "", kind: "", people: "", until: "" };

/** "Pro prvních 40 lidí" and the like. */
const conditionsOf = ({ kind, people, ends_on, used }: BoostDiscount) =>
  [
    kind ? GOODS[kind] : "Zboží i práce",
    people ? `využito ${used} z ${people}` : `využito ${used}×`,
    ends_on && `do ${czechDate(ends_on)}`,
  ]
    .filter(Boolean)
    .join(", ");

export function BoostDiscountsAdmin() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(EMPTY);
  const query = useQuery({
    queryKey: ["boost-discounts"],
    queryFn: getBoostDiscounts,
  });
  const refresh = () => {
    for (const key of ["boost-discounts", "boost-quote"]) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
  const add = useMutation({
    mutationFn: addBoostDiscount,
    onSuccess: () => {
      setDraft(EMPTY);
      refresh();
    },
  });
  const end = useMutation({ mutationFn: endBoostDiscount, onSuccess: refresh });
  const change = (part: Partial<typeof EMPTY>) =>
    setDraft((all) => ({ ...all, ...part }));
  const failure = add.error ?? end.error;
  const { data = [] } = query;
  return (
    <section className="mb-8 space-y-3">
      <h2 className="font-semibold text-xl">Slevy</h2>
      <form
        className="grid gap-4 rounded-lg bg-muted p-4 sm:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          add.mutate({
            percent: Number(draft.percent),
            code: draft.code.trim() || null,
            kind: (draft.kind || null) as BoostKind | null,
            people: draft.people ? Number(draft.people) : null,
            ends_on: draft.until || null,
          });
        }}
      >
        <Field help="Od 1 do 100. Sto znamená zdarma." label="Sleva v %">
          {(id) => (
            <Input
              id={id}
              max={100}
              min={1}
              onChange={(event) => change({ percent: event.target.value })}
              required
              type="number"
              value={draft.percent}
            />
          )}
        </Field>
        <Field
          help="Bez kódu platí sleva pro všechny. Písmena bez diakritiky, číslice a pomlčka."
          label="Kód"
        >
          {(id) => (
            <Input
              autoComplete="off"
              id={id}
              maxLength={30}
              minLength={3}
              onChange={(event) =>
                change({ code: event.target.value.toUpperCase() })
              }
              pattern="[A-Z0-9\-]+"
              title="Písmena bez diakritiky, číslice a pomlčka"
              value={draft.code}
            />
          )}
        </Field>
        <Field help="Co si člen se slevou může zvýraznit." label="Na co platí">
          {(id) => (
            <NativeSelect
              id={id}
              onChange={(event) => change({ kind: event.target.value })}
              value={draft.kind}
            >
              <option value="">Zboží i práce</option>
              {Object.entries(GOODS).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field
          help="Potom sleva skončí. Prázdné znamená bez omezení."
          label="Jen pro prvních … lidí"
        >
          {(id) => (
            <Input
              id={id}
              max={100_000}
              min={1}
              onChange={(event) => change({ people: event.target.value })}
              type="number"
              value={draft.people}
            />
          )}
        </Field>
        <Field
          help="Tento den ještě platí. Prázdné znamená bez konce."
          label="Platí do"
        >
          {(id) => (
            <Input
              id={id}
              onChange={(event) => change({ until: event.target.value })}
              type="date"
              value={draft.until}
            />
          )}
        </Field>
        <Button
          className="self-end justify-self-start"
          loading={add.isPending}
          type="submit"
        >
          Přidat slevu
        </Button>
      </form>
      <p className="text-muted-foreground text-sm">
        Každý člen využije jednu slevu jen jednou. Slevy se nesčítají, platí ta
        nejvyšší.
      </p>
      {failure && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(failure)}
        </p>
      )}
      <ListState
        empty={data.length === 0}
        query={query}
        text="Zatím žádná sleva"
      />
      {data.map((discount) => {
        const over = isDiscountOver(discount);
        return (
          <Card
            className="gap-2 p-4"
            data-testid="boost-discount"
            key={discount.id}
          >
            <h3 className="wrap-anywhere font-semibold">
              {discount.percent} %,{" "}
              {discount.code ? `kód ${discount.code}` : "pro všechny"}
            </h3>
            <p className="text-sm">
              {over && "Skončila. "}
              {conditionsOf(discount)}
            </p>
            {!discount.ended_at && (
              <Button
                className="self-start"
                disabled={end.isPending}
                onClick={() => end.mutate(discount.id)}
                variant="outline"
              >
                Ukončit slevu
              </Button>
            )}
          </Card>
        );
      })}
    </section>
  );
}
