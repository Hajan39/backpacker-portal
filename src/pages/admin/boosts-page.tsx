/**
 * Orders of paid promotion. English only, like the rest of the admin. Money
 * is returned in Stripe, not here: docs/boost.md.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminNav } from "@/components/admin/admin-nav";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  allBoostOrders,
  boostTrouble,
  checkBoostOrder,
  priceOf,
} from "@/services/boost/boost-service";
import { formatDate } from "@/utils/format-date";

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
        {order.title}, {priceOf(order, "en")}
        {!order.live && " (trial)"}
      </h3>
      <p className="text-sm">
        {formatDate(order.created_at)}: {order.payment}
        {order.refunded_amount > 0 &&
          `, returned ${priceOf({ ...order, amount: order.refunded_amount }, "en")}`}
      </p>
      {trouble && <p className="font-medium text-danger text-sm">{trouble}</p>}
      <p className="break-all text-muted-foreground text-sm">
        Order {order.id}
        {order.payment_intent && `, payment ${order.payment_intent}`}
      </p>
      <ul className="text-sm">
        {order.boost_events.map((event) => (
          <li key={event.id}>
            {formatDate(event.created_at)}: {event.type}, then {event.payment}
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
          Compare with Stripe
        </Button>
      )}
      {check.isError && (
        <p className="text-danger text-sm" role="alert">
          Stripe could not be asked ({check.error.message}).
        </p>
      )}
    </Card>
  );
}

const BoostsPage: React.FC = () => {
  const {
    data = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["all-boost-orders"],
    queryFn: allBoostOrders,
  });
  const troubled = data.filter((order) => boostTrouble(order));
  const others = data.filter((order) => !boostTrouble(order));
  return (
    <PageLayout maxWidth="lg" title="Promoted adverts">
      <SEOHead
        description="Orders of paid promotion."
        noIndex={true}
        title="Promoted adverts"
      />
      <AdminNav />
      {isLoading && <LoadingSpinner />}
      {isError && (
        <p className="text-danger" role="alert">
          The orders could not be loaded.
        </p>
      )}
      {!(isLoading || isError) && data.length === 0 && <p>No orders yet.</p>}
      {(
        [
          ["Needs attention", troubled],
          ["Other orders", others],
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
    </PageLayout>
  );
};

export default BoostsPage;
