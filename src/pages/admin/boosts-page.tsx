/**
 * Orders of paid promotion. Money is returned in Stripe, not here:
 * docs/boost.md.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import { czechTime } from "@/components/admin/admin-texts";
import { BoostDiscountsAdmin } from "@/components/admin/boost-discounts-admin";
import { BoostPricesAdmin } from "@/components/admin/boost-prices-admin";
import { PromotedJobsAdmin } from "@/components/admin/promoted-jobs-admin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  allBoostOrders,
  boostTrouble,
  checkBoostOrder,
  priceOf,
} from "@/services/boost/boost-service";

const PAYMENTS: Record<string, string> = {
  pending: "čeká na zaplacení",
  processing: "platba se zpracovává",
  paid: "zaplaceno",
  failed: "platba selhala",
  expired: "nezaplaceno včas",
  refunded: "peníze vráceny",
  disputed: "banka platbu zpochybnila",
};
type Order = Awaited<ReturnType<typeof allBoostOrders>>[number];

function OrderItem({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const check = useMutation({
    mutationFn: () => checkBoostOrder(order.id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["all-boost-orders"] }),
  });
  const trouble = boostTrouble(order);
  return (
    <Card className="gap-2 p-4" data-testid="boost-order">
      <h3 className="wrap-anywhere font-semibold">
        {order.title}, {priceOf(order, "cs")}
        {!order.live && " (zkušební)"}
      </h3>
      <p className="text-sm">
        {czechTime(order.created_at)}:{" "}
        {PAYMENTS[order.payment] ?? order.payment}
        {order.refunded_amount > 0 &&
          `, vráceno ${priceOf({ ...order, amount: order.refunded_amount }, "cs")}`}
      </p>
      {order.full_amount !== null && order.full_amount > order.amount && (
        <p className="text-sm">
          Se slevou z {priceOf({ ...order, amount: order.full_amount }, "cs")}
        </p>
      )}
      {trouble && <p className="font-medium text-danger text-sm">{trouble}</p>}
      <p className="break-all text-muted-foreground text-sm">
        Objednávka {order.id}
        {order.payment_intent && `, platba ${order.payment_intent}`}
      </p>
      <ul className="text-sm">
        {order.boost_events.map((event) => (
          <li key={event.id}>
            {czechTime(event.created_at)}: {event.type}, pak{" "}
            {PAYMENTS[event.payment] ?? event.payment}
          </li>
        ))}
      </ul>
      {order.session_id && (
        <Button
          className="self-start"
          loading={check.isPending}
          onClick={() => check.mutate()}
          variant="outline"
        >
          Porovnat se Stripe
        </Button>
      )}
      {check.isError && (
        <p className="text-danger text-sm" role="alert">
          Stripe neodpověděl ({check.error.message}).
        </p>
      )}
    </Card>
  );
}

const BoostsPage: React.FC = () => {
  const query = useQuery({
    queryKey: ["all-boost-orders"],
    queryFn: allBoostOrders,
  });
  const { data = [] } = query;
  const troubled = data.filter((order) => boostTrouble(order));
  const others = data.filter((order) => !boostTrouble(order));
  return (
    <AdminPage title="Placené inzeráty">
      <BoostPricesAdmin />
      <BoostDiscountsAdmin />
      <PromotedJobsAdmin />
      <h2 className="mb-3 font-semibold text-xl">Objednávky</h2>
      <ListState
        empty={data.length === 0}
        query={query}
        text="Zatím žádné objednávky"
      />
      {(
        [
          ["Potřebují pozornost", troubled],
          ["Ostatní objednávky", others],
        ] as const
      ).map(
        ([title, orders]) =>
          orders.length > 0 && (
            <section className="mb-8 space-y-3" key={title}>
              <h2 className="font-semibold text-xl">
                {title} ({orders.length})
              </h2>
              {orders.map((order) => (
                <OrderItem key={order.id} order={order} />
              ))}
            </section>
          )
      )}
    </AdminPage>
  );
};

export default BoostsPage;
