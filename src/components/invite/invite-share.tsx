import { useTranslation } from "react-i18next";
import { ShareButton } from "@/components/common/share-button";
import { buildInviteUrl } from "@/services/referrals/referrals-service";

export function InviteShare({ userId }: { userId: string }) {
  const { t } = useTranslation();
  return (
    <ShareButton
      className="min-h-11 shrink-0"
      contentType="invite"
      id={userId}
      size="default"
      text={t(
        "invite.shareText",
        "Seasonal and working holiday jobs on Backpacker Portal."
      )}
      title={t("invite.shareTitle", "Backpacker Portal")}
      url={buildInviteUrl(userId)}
      variant="default"
    />
  );
}
