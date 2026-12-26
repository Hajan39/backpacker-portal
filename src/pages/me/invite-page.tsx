import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Award, Gift, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePromotionCredits } from "@/components/boost/use-promotion-credits";
import { PageLayout } from "@/components/common/page-layout";
import { InviteShare } from "@/components/invite/invite-share";
import { SEOHead } from "@/components/seo/seo-head";
import { useAuth } from "@/contexts/auth/auth-context";
import { daysText } from "@/services/referrals/promotion-credits";
import {
  buildInviteUrl,
  getMyInvites,
  referralProgress,
} from "@/services/referrals/referrals-service";

const BOX = "rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6";
const HEADING =
  "flex items-center gap-2 font-sans font-semibold text-foreground text-lg";
const ICON = "size-5 shrink-0 text-primary";

function Counts({ joined, counted }: { joined: number; counted: number }) {
  const { t } = useTranslation(["invite", "translation"]);
  const { current, next, remaining } = referralProgress(counted);
  const tier = (key: string) => t(`translation:invite.tier.${key as "scout"}`);
  return (
    <>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-center">
        {[
          ["joined", joined],
          ["counted", counted],
        ].map(([key, value]) => (
          <div
            className="flex flex-col-reverse rounded-xl bg-muted p-3"
            key={key}
          >
            <dt className="text-muted-foreground text-sm">
              {t(key as "joined")}
            </dt>
            <dd className="font-bold text-2xl text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      {(current || next) && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 text-muted-foreground text-sm">
          {current && (
            <span className="inline-flex items-center gap-1 font-semibold text-primary">
              <Award aria-hidden="true" className="size-4" />
              {tier(current.key)}
            </span>
          )}
          {next && (
            <span>
              {t("translation:invite.toNext", {
                remaining,
                tier: tier(next.key),
              })}
            </span>
          )}
        </p>
      )}
    </>
  );
}

function Credits() {
  const { t, i18n } = useTranslation("invite");
  const { credits, isLoading } = usePromotionCredits();
  if (isLoading) {
    return <div className="mt-3 h-11 animate-pulse rounded-xl bg-muted" />;
  }
  if (credits.length === 0) {
    return <p className="mt-2 text-muted-foreground">{t("noCredits")}</p>;
  }
  return (
    <>
      <ul className="mt-2 divide-y divide-border">
        {credits.map(({ id, days, expires_at }) => (
          <li
            className="flex min-h-11 flex-wrap items-center justify-between gap-x-4"
            data-testid="credit"
            key={id}
          >
            <span className="font-semibold text-foreground">
              {daysText(days, i18n.language)}
            </span>
            <span className="text-muted-foreground text-sm">
              {t("until", {
                date: new Date(expires_at).toLocaleDateString(i18n.language, {
                  dateStyle: "medium",
                }),
              })}
            </span>
          </li>
        ))}
      </ul>
      <Link
        className="mt-2 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
        to="/me/listings"
      >
        {t("choose")}
      </Link>
    </>
  );
}

const InvitePage: React.FC = () => {
  const { t } = useTranslation(["invite", "translation"]);
  const { currentUser } = useAuth();
  const id = currentUser?.id ?? "";
  const invites = useQuery({
    queryKey: ["my-invites", id],
    queryFn: () => getMyInvites(id),
    enabled: Boolean(id),
  });

  return (
    <PageLayout description={t("intro")} maxWidth="lg" title={t("title")}>
      <SEOHead description={t("intro")} noIndex={true} title={t("title")} />
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-primary-line bg-primary-soft p-4 sm:flex-row sm:p-6">
          <input
            aria-label={t("translation:invite.linkLabel")}
            className="min-h-11 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-base text-foreground"
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            value={buildInviteUrl(id)}
          />
          <InviteShare userId={id} />
        </div>

        <section className={BOX}>
          <dl className="space-y-3 text-foreground">
            <div>
              <dt className="font-semibold">{t("friendTitle")}</dt>
              <dd>{t("friend")}</dd>
            </div>
            <div>
              <dt className="font-semibold">{t("youTitle")}</dt>
              <dd>
                {t("you")} {t("more")}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-muted-foreground text-sm">{t("what")}</p>
        </section>

        <section aria-labelledby="invite-credits" className={BOX}>
          <h2 className={HEADING} id="invite-credits">
            <Gift aria-hidden="true" className={ICON} />
            {t("credits")}
          </h2>
          <Credits />
        </section>

        <section aria-labelledby="invite-mine" className={BOX}>
          <h2 className={HEADING} id="invite-mine">
            <UserPlus aria-hidden="true" className={ICON} />
            {t("mine")}
          </h2>
          {invites.isError ? (
            <p className="mt-2 text-danger" role="alert">
              {t("translation:common.error")}
            </p>
          ) : (
            <Counts {...(invites.data ?? { joined: 0, counted: 0 })} />
          )}
        </section>

        <ul className="list-disc space-y-1 pl-5 text-muted-foreground text-sm">
          {(["rule1", "rule2", "rule3"] as const).map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      </div>
    </PageLayout>
  );
};

export default InvitePage;
