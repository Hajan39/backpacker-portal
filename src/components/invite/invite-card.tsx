import { Link } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { InviteShare } from "./invite-share";

/** The link of a member and what it brings; the rest is on /me/invite. */
export function InviteCard() {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  if (!currentUser) {
    return null;
  }
  return (
    <section
      aria-labelledby="home-invite"
      className="mx-auto max-w-5xl px-4 py-4 sm:px-6"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-primary-line bg-primary-soft p-4 sm:p-6">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="font-semibold text-lg sm:text-xl" id="home-invite">
            <Link
              className="inline-flex min-h-11 items-center gap-2 text-foreground hover:text-primary hover:underline"
              to="/me/invite"
            >
              <UserPlus
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              {t("invite.menu", "Invite friends")}
            </Link>
          </h2>
          <p className="text-foreground text-sm">
            {t(
              "invite.subtitle",
              "For everybody who becomes active you get 7 days of promotion for an advert."
            )}
          </p>
        </div>
        <InviteShare userId={currentUser.id} />
      </div>
    </section>
  );
}
