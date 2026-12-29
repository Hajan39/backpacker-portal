import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FreePromotion } from "@/components/boost/free-promotion";
import { useBoostOffer } from "@/components/boost/use-boost-offer";
import { usePromotionCredits } from "@/components/boost/use-promotion-credits";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  type BoostOrder,
  checkBoostOrder,
  currentBoostOrders,
  priceOf,
  startBoost,
} from "@/services/boost/boost-service";
import { getListingWithDetails } from "@/services/listings/listings-service";
import { hasPaidPromotion } from "@/settings/platform";

const route = getRouteApi("/me/boost/$id");
const LINK = "font-medium text-primary underline underline-offset-2";
const TERMS = ["start", "place", "end", "rules", "refund", "stripe"];
const REFUSALS = ["not_for_sale", "already_promoted", "payment_in_progress"];
const POLL_MS = 3000;
// After a minute it is not worth hurrying, but the page goes on asking.
const QUICK_POLLS = 20;
const SLOW_POLL_MS = 30_000;

/** The page never says "promoted" by itself: it waits for the server. */
function stateText(
  order: BoostOrder | undefined,
  back: string | undefined
): string | null {
  if (order?.problem) {
    return "problem";
  }
  if (order?.payment === "processing") {
    return "waiting";
  }
  if (order?.payment === "pending") {
    if (back === "paid") {
      return "waiting";
    }
    return back === "cancelled" ? back : null;
  }
  return order && ["failed", "refunded", "disputed"].includes(order.payment)
    ? order.payment
    : null;
}

const BoostPage: React.FC = () => {
  const { t, i18n } = useTranslation("boost");
  const { id } = route.useParams();
  const { back } = route.useSearch();
  const [agreed, setAgreed] = useState(false);
  const { offer, isLoading } = useBoostOffer();

  const { credits, isLoading: creditsLoading } = usePromotionCredits();
  const [credit] = credits;

  const orders = useQuery({
    queryKey: ["boost-orders", id],
    queryFn: () => currentBoostOrders(id),
    refetchInterval: ({ state: { data, dataUpdateCount } }) => {
      if (stateText(data?.[0], back) !== "waiting") {
        return false;
      }
      return dataUpdateCount < QUICK_POLLS ? POLL_MS : SLOW_POLL_MS;
    },
  });
  const newest = orders.data?.[0];
  const listing = useQuery({
    queryKey: ["boost-listing", id, newest?.payment],
    queryFn: () => getListingWithDetails(id),
  });
  const ask = useMutation({
    mutationFn: checkBoostOrder,
    onSuccess: () => orders.refetch(),
  });
  const pay = useMutation({
    mutationFn: () => startBoost(id),
    onSuccess: (url) => window.location.assign(url),
  });

  const until = listing.data?.promoted_until;
  const state = hasPaidPromotion ? stateText(newest, back) : null;
  const forSale = listing.data?.status === "for_sale";
  const refusal = pay.isError ? pay.error.message : null;

  return (
    <PageLayout maxWidth="md" title={t("title")}>
      <SEOHead description={t("title")} noIndex={true} title={t("title")} />
      {isLoading || creditsLoading || listing.isLoading || orders.isLoading ? (
        <LoadingSpinner />
      ) : (
        <Card className="gap-4 p-5 text-foreground sm:p-6">
          <h2 className="wrap-anywhere font-semibold text-xl">
            {listing.data?.title}
          </h2>
          <div aria-live="polite" className="space-y-2">
            {until && (
              <p className="rounded-xl bg-success-soft p-4">
                {t("active", {
                  date: new Date(until).toLocaleDateString(
                    i18n.resolvedLanguage,
                    { dateStyle: "long" }
                  ),
                })}
              </p>
            )}
            {!until && state && (
              <p className="rounded-xl bg-warning-soft p-4">{t(state)}</p>
            )}
          </div>
          {!until && state === "waiting" && newest && (
            <>
              <Button
                loading={ask.isPending}
                onClick={() => ask.mutate(newest.id)}
                variant="outline"
              >
                {t("checkNow")}
              </Button>
              {ask.isError && (
                <p className="text-danger" role="alert">
                  {t("error")}
                </p>
              )}
            </>
          )}
          {!until && credit && forSale && state !== "waiting" && (
            <FreePromotion
              credit={credit}
              listing={id}
              onDone={() => listing.refetch()}
            />
          )}
          {!(until || offer || credit) && <p>{t("unavailable")}</p>}
          {!until && (offer || credit) && !forSale && (
            <p>{t("not_for_sale")}</p>
          )}
          {!until && offer && forSale && state !== "waiting" && (
            <>
              <p>{t("intro", { count: offer.days })}</p>
              <p className="font-semibold text-2xl">
                {priceOf(offer, i18n.language)}{" "}
                <span className="font-normal text-base text-muted-foreground">
                  {t(offer.vat === "included" ? "vatIncluded" : "vatNone")}
                </span>
              </p>
              <h3 className="font-semibold text-lg">{t("terms.title")}</h3>
              <ul className="list-disc space-y-2 pl-5">
                {TERMS.map((key) => (
                  <li key={key}>
                    {t(`terms.${key}`, { count: offer.days })}{" "}
                    {key === "refund" && (
                      <Link className={LINK} to="/info/contact">
                        {t("contact")}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
              {offer.test && (
                <p className="rounded-xl bg-info-soft p-4">{t("test")}</p>
              )}
              <label className="flex min-h-11 items-start gap-3">
                <input
                  checked={agreed}
                  className="mt-1 size-5 shrink-0 accent-primary"
                  onChange={(event) => setAgreed(event.target.checked)}
                  type="checkbox"
                />
                <span>{t("agree")}</span>
              </label>
              {refusal && (
                <p className="text-danger" role="alert">
                  {t(REFUSALS.includes(refusal) ? refusal : "error")}
                </p>
              )}
              <Button
                disabled={!agreed || pay.isSuccess}
                loading={pay.isPending}
                onClick={() => pay.mutate()}
              >
                {t("pay", { price: priceOf(offer, i18n.language) })}
              </Button>
            </>
          )}
        </Card>
      )}
    </PageLayout>
  );
};

export default BoostPage;
