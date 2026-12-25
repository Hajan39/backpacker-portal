import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Handshake, Mail, Star } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { getMemberTrust } from "@/services/trust/trust-service";

function Signal({
  icon: Icon,
  title,
  note,
}: {
  icon: typeof Mail;
  title: ReactNode;
  note?: string;
}) {
  return (
    <li className="flex gap-3">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="min-w-0">
        <p className="font-medium text-foreground">{title}</p>
        {note && <p className="text-muted-foreground text-sm">{note}</p>}
      </div>
    </li>
  );
}

/** What the site itself knows about a member, and what that does not prove. */
export function MemberTrustCard({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation(["trust", "translation"]);
  const locale = i18n.resolvedLanguage;
  const { data } = useQuery({
    queryKey: ["member-trust", userId],
    queryFn: () => getMemberTrust(userId),
  });
  if (!data) {
    return null;
  }
  const since = new Date(`${data.member_since}T12:00:00Z`);
  return (
    <Card data-testid="member-trust">
      <CardContent className="space-y-4 pt-6">
        <h2 className="font-semibold text-foreground text-lg">
          {t("trust:trust.title")}
        </h2>
        <ul className="space-y-3">
          <Signal
            icon={Star}
            note={t("trust:ratings.basis")}
            title={
              data.rating_count > 0
                ? t("translation:reviews.average", {
                    rating: data.rating?.toLocaleString(locale),
                    total: data.rating_count,
                  })
                : t("trust:trust.noRatings")
            }
          />
          {data.deals !== null && (
            <Signal
              icon={Handshake}
              note={t("trust:trust.dealsNote")}
              title={t("trust:trust.deals", {
                deals: data.deals,
                people: data.deal_partners,
              })}
            />
          )}
          <Signal
            icon={Mail}
            note={t("trust:trust.emailNote")}
            title={t(
              data.email_confirmed
                ? "trust:trust.emailOn"
                : "trust:trust.emailOff"
            )}
          />
          <Signal
            icon={CalendarDays}
            title={t("trust:trust.since", {
              date: since.toLocaleDateString(locale, {
                month: "long",
                year: "numeric",
              }),
            })}
          />
        </ul>
        <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning">
          {t("trust:trust.note")}
        </p>
      </CardContent>
    </Card>
  );
}
