import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { CodeField } from "@/components/boost/code-field";
import { useBoostOffer } from "@/components/boost/use-boost-offer";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Notice } from "@/components/common/notice";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  type BoostKind,
  type BoostOrder,
  checkBoostOrder,
  currentBoostOrders,
  priceOf,
  quoteBoost,
  startBoost,
} from "@/services/boost/boost-service";
import { getContactEmail } from "@/settings/contact-config";

const LINK = "font-medium text-primary underline underline-offset-2";
const TERMS = ["start", "place", "end", "rules", "refund"];
/** What holds only when money changes hands. */
const PAID_TERMS = ["withdraw", "stripe"];
/** Words that differ between an advert for goods and a job. */
const OF_JOB = [
  "title",
  "intro",
  "terms.place",
  "terms.end",
  "not_for_sale",
  "already_promoted",
];
const REFUSALS = [
  "not_for_sale",
  "already_promoted",
  "payment_in_progress",
  "bad_code",
  "price_changed",
];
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

/** What is promoted, as the page of its kind read it. */
export type Promoted = {
  title?: string;
  /** Until when it is promoted already. */
  until?: string | null;
  /** Visitors see it now, so promoting it makes sense. */
  forSale: boolean;
};
type CheckoutProps = {
  kind: BoostKind;
  id: string;
  back?: string;
  item: Promoted;
  loading: boolean;
  /** The payment of the order as it is now, whenever that is learnt. */
  onPayment: (payment?: string) => void;
  /** A way to promote without paying. */
  free?: ReactNode;
};

export function Checkout({
  kind,
  id,
  back,
  item: { title, until, forSale },
  loading,
  onPayment,
  free,
}: CheckoutProps) {
  const { t: read, i18n } = useTranslation(["boost", "trips"]);
  const t = (key: string, values?: object): string =>
    read(
      kind === "job" && OF_JOB.includes(key)
        ? `job.${key.replace("terms.", "")}`
        : key,
      { ...values }
    );
  const [agreed, setAgreed] = useState(false);
  const [code, setCode] = useState<string>();
  const { offer: sale, isLoading } = useBoostOffer(kind);
  const quoted = useQuery({
    queryKey: ["boost-quote", kind, id, code],
    queryFn: () => quoteBoost({ kind, id, code }),
    enabled: !!sale && forSale && !until,
    // The page stays as it is while a code is looked up.
    placeholderData: (before) => before,
  });
  const offer = quoted.data;

  const orders = useQuery({
    queryKey: ["boost-orders", kind, id],
    queryFn: async () => {
      const found = await currentBoostOrders(kind, id);
      onPayment(found[0]?.payment);
      return found;
    },
    refetchInterval: ({ state: { data, dataUpdateCount } }) => {
      if (stateText(data?.[0], back) !== "waiting") {
        return false;
      }
      return dataUpdateCount < QUICK_POLLS ? POLL_MS : SLOW_POLL_MS;
    },
  });
  const newest = orders.data?.[0];
  const ask = useMutation({
    mutationFn: checkBoostOrder,
    onSuccess: () => orders.refetch(),
  });
  const pay = useMutation({
    mutationFn: (amount: number) =>
      startBoost({ kind, id, code: offer?.code_ok ? code : undefined }, amount),
    onSuccess: (url) => window.location.assign(url),
    onError: () => quoted.refetch(),
  });

  const codeProblem = offer?.code_wait ? read("trips:limit") : t("bad_code");
  const state = stateText(newest, back);
  const refusal = pay.isError ? pay.error.message : null;

  return (
    <PageLayout maxWidth="md" title={t("title")}>
      <SEOHead description={t("title")} noIndex={true} title={t("title")} />
      {isLoading || loading || orders.isLoading || quoted.isLoading ? (
        <LoadingSpinner />
      ) : (
        <Card className="gap-4 p-5 text-foreground sm:p-6">
          <h2 className="wrap-anywhere font-semibold text-xl">{title}</h2>
          <div aria-live="polite" className="space-y-2">
            {until && (
              <Notice>
                {t("active", {
                  date: new Date(until).toLocaleDateString(
                    i18n.resolvedLanguage,
                    { dateStyle: "long" }
                  ),
                })}
              </Notice>
            )}
            {!until && state && <Notice tone="warning">{t(state)}</Notice>}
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
          {!until && forSale && state !== "waiting" && free}
          {!(until || sale || free) && <p>{t("unavailable")}</p>}
          {!until && (sale || free) && !forSale && <p>{t("not_for_sale")}</p>}
          {!until && quoted.isError && !offer && (
            <p className="text-danger" role="alert">
              {t("error")}
            </p>
          )}
          {!until && offer && forSale && state !== "waiting" && (
            <>
              <p>{t("intro", { count: offer.days })}</p>
              <p className="font-semibold text-2xl">
                {offer.percent > 0 && (
                  <del className="mr-2 font-normal text-lg text-muted-foreground">
                    {priceOf(
                      { ...offer, amount: offer.full_amount },
                      i18n.language
                    )}
                  </del>
                )}
                {priceOf(offer, i18n.language)}{" "}
                <span className="font-normal text-base text-muted-foreground">
                  {t(offer.vat === "included" ? "vatIncluded" : "vatNone")}
                </span>
              </p>
              {offer.percent > 0 && (
                <p>{t("discount", { percent: offer.percent })}</p>
              )}
              {offer.codes && (
                <CodeField
                  onUse={setCode}
                  problem={code && !offer.code_ok ? codeProblem : undefined}
                />
              )}
              <h3 className="font-semibold text-lg">{t("terms.title")}</h3>
              <ul className="list-disc space-y-2 pl-5">
                {[...TERMS, ...(offer.amount > 0 ? PAID_TERMS : [])].map(
                  (key) => (
                    <li key={key}>
                      {t(`terms.${key}`, {
                        count: offer.days,
                        email: getContactEmail("support"),
                      })}{" "}
                      {key === "refund" && (
                        <Link className={LINK} to="/info/contact">
                          {t("contact")}
                        </Link>
                      )}
                    </li>
                  )
                )}
              </ul>
              <Link className={LINK} to="/legal/terms-of-service">
                {read("translation:footer.legal.terms")}
              </Link>
              {offer.test && <Notice>{t("test")}</Notice>}
              <label className="flex min-h-11 items-start gap-3">
                <input
                  checked={agreed}
                  className="mt-1 size-5 shrink-0 accent-primary"
                  onChange={(event) => setAgreed(event.target.checked)}
                  type="checkbox"
                />
                <span>{t(offer.amount > 0 ? "agreePaid" : "agree")}</span>
              </label>
              {refusal && (
                <p className="text-danger" role="alert">
                  {t(REFUSALS.includes(refusal) ? refusal : "error")}
                </p>
              )}
              <Button
                disabled={!agreed || pay.isSuccess}
                loading={pay.isPending}
                onClick={() => pay.mutate(offer.amount)}
              >
                {offer.amount === 0
                  ? t("payFree")
                  : t("pay", { price: priceOf(offer, i18n.language) })}
              </Button>
            </>
          )}
        </Card>
      )}
    </PageLayout>
  );
}
