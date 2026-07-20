import { useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ShareButton } from "@/components/common/share-button";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  buildInviteUrl,
  getMyReferralCount,
  referralProgress,
  type ReferralTier,
} from "@/services/referrals/referrals-service";

const TIER_FALLBACK: Record<string, string> = {
  scout: "Scout",
  ambassador: "Ambassador",
  legend: "Legend",
};

/**
 * Logged-in invite widget: gives the user their referral link and a share
 * action, and shows how many travelers they've brought in. Renders nothing for
 * signed-out visitors.
 */
export function InviteCard() {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  const inviteUrl = useMemo(
    () => (currentUser ? buildInviteUrl(currentUser.id) : ""),
    [currentUser]
  );

  const { data: count } = useQuery({
    queryKey: ["my-referrals", currentUser?.id],
    queryFn: () => getMyReferralCount(currentUser?.id ?? ""),
    enabled: !!currentUser,
    staleTime: 1000 * 60 * 5,
  });

  if (!currentUser) {
    return null;
  }

  return (
    <section className="bg-slate-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-3xl rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 to-teal-50 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white">
              <UserPlus className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-bold font-heading text-slate-800 text-xl">
                {t("invite.title", "Invite friends, grow your crew")}
              </h2>
              <p className="text-slate-600 text-sm">
                {t(
                  "invite.subtitle",
                  "Share your link — every traveler who joins helps the whole community."
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              aria-label={t("invite.linkLabel", "Your invite link")}
              className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-slate-600 text-sm"
              onFocus={(e) => e.currentTarget.select()}
              readOnly
              value={inviteUrl}
            />
            <ShareButton
              className="shrink-0"
              contentType="invite"
              id={currentUser.id}
              size="default"
              text={t(
                "invite.shareText",
                "Join me on Backpacker Portal — travel jobs, gear & a global community."
              )}
              title={t("invite.shareTitle", "Backpacker Portal")}
              url={inviteUrl}
              variant="default"
            />
          </div>

          {typeof count === "number" && (
            <ReferralProgress count={count} />
          )}
        </div>
      </div>
    </section>
  );
}

function ReferralProgress({ count }: { count: number }) {
  const { t } = useTranslation();
  const { current, next, remaining } = referralProgress(count);

  const tierLabel = (tier: ReferralTier) =>
    t(`invite.tier.${tier.key}`, TIER_FALLBACK[tier.key] ?? tier.key);

  return (
    <div className="mt-4 space-y-1">
      {current ? (
        <p className="font-semibold text-primary-700 text-sm">
          {current.emoji} {tierLabel(current)} ·{" "}
          {t("invite.invited", "{{count}} invited", { count })}
        </p>
      ) : (
        <p className="text-slate-600 text-sm">
          {t(
            "invite.startPrompt",
            "Invite your first traveler to earn a badge."
          )}
        </p>
      )}
      {next && (
        <p className="text-slate-500 text-xs">
          {t("invite.toNext", "{{remaining}} more to {{tier}} {{emoji}}", {
            remaining,
            tier: tierLabel(next),
            emoji: next.emoji,
          })}
        </p>
      )}
    </div>
  );
}
