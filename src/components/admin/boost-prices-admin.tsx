/** Prices of promotion, see docs/boost.md. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import {
  type BoostPrice,
  CURRENCIES,
  centsOf,
  getBoostPrices,
  saveBoostPrice,
} from "@/services/boost/boost-prices";
import type { BoostKind } from "@/services/boost/boost-service";
import { ListState } from "./admin-page";
import { problemOf } from "./admin-texts";
import { Field } from "./field";

export const GOODS: Record<BoostKind, string> = {
  listing: "Zboží na tržišti",
  job: "Nabídky práce",
};

function PriceForm({ price }: { price: BoostPrice }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(
    (price.amount / 100).toFixed(2).replace(".", ",")
  );
  const [currency, setCurrency] = useState(price.currency);
  const [days, setDays] = useState(`${price.days}`);
  const [onSale, setOnSale] = useState(price.on_sale);
  const cents = centsOf(amount);
  const save = useMutation({
    mutationFn: saveBoostPrice,
    onSuccess: () => {
      for (const key of ["boost-prices", "boost-offer", "boost-quote"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
  return (
    <Card className="p-4 sm:p-4" data-testid="boost-price">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (cents) {
            save.mutate({
              ...price,
              amount: cents,
              currency,
              days: Number(days),
              on_sale: onSale,
            });
          }
        }}
      >
        <h3 className="font-semibold">{GOODS[price.kind]}</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field help="Kolik člen zaplatí za celou dobu." label="Cena">
            {(id) => (
              <Input
                id={id}
                inputMode="decimal"
                onChange={(event) => setAmount(event.target.value)}
                required
                value={amount}
              />
            )}
          </Field>
          <Field help="V této měně se platí." label="Měna">
            {(id) => (
              <NativeSelect
                id={id}
                onChange={(event) => setCurrency(event.target.value)}
                value={currency}
              >
                {CURRENCIES.map((code) => (
                  <option key={code}>{code}</option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            help="Jak dlouho zvýraznění trvá, nejvýš 90 dní."
            label="Počet dní"
          >
            {(id) => (
              <Input
                id={id}
                max={90}
                min={1}
                onChange={(event) => setDays(event.target.value)}
                required
                type="number"
                value={days}
              />
            )}
          </Field>
        </div>
        <div className="flex min-h-11 items-center gap-3">
          <Switch
            aria-label={`V prodeji: ${GOODS[price.kind]}`}
            checked={onSale}
            onCheckedChange={setOnSale}
          />
          <span>{onSale ? "V prodeji" : "Není v prodeji"}</span>
        </div>
        {!cents && (
          <p className="text-danger text-sm" role="alert">
            Cena musí být číslo aspoň 1, například 99 nebo 99,50.
          </p>
        )}
        {save.isError && (
          <p className="text-danger text-sm" role="alert">
            {problemOf(save.error)}
          </p>
        )}
        <Button disabled={!cents} loading={save.isPending} type="submit">
          Uložit cenu
        </Button>
      </form>
    </Card>
  );
}

export function BoostPricesAdmin() {
  const query = useQuery({
    queryKey: ["boost-prices"],
    queryFn: getBoostPrices,
  });
  const { data = [] } = query;
  return (
    <section className="mb-8 space-y-3">
      <h2 className="font-semibold text-xl">Ceny</h2>
      <ListState
        empty={data.length === 0}
        query={query}
        text="Ceny se nenašly"
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {data.map((price) => (
          // A saved price starts the form again.
          <PriceForm key={`${price.kind}${price.updated_at}`} price={price} />
        ))}
      </div>
    </section>
  );
}
