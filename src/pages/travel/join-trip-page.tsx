import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { SignInNotice } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  acceptPlanInvite,
  type MemberRole,
  planInvite,
  tripProblem,
} from "@/services/travel/trip-service";

const JoinTripPage: React.FC = () => {
  const { t } = useTranslation("trips");
  const { t: tr } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, isSessionReady } = useAuth();
  const secret = useLocation({ select: ({ hash }) => hash });
  const {
    data: invite,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["plan-invite", secret, currentUser?.id],
    queryFn: () => planInvite(secret),
    enabled: Boolean(currentUser),
    gcTime: 0,
  });
  const accept = useMutation({
    mutationFn: () => acceptPlanInvite(secret),
    onSuccess: (planId) =>
      navigate({ to: "/travel/$planId", params: { planId } }),
    onError: () => refetch(),
  });

  return (
    <PageLayout maxWidth="lg" title={t("joinTitle")}>
      <SEOHead description={t("joinTitle")} noIndex title={t("joinTitle")} />
      {isSessionReady && !currentUser && (
        <SignInNotice
          button={tr("auth.signIn")}
          next={`/trip/join#${secret}`}
          text={t("joinSignIn")}
        />
      )}
      {isError && (
        <p className="text-danger" role="alert">
          {t("failed")}
        </p>
      )}
      {invite === null && <p className="text-foreground">{t("ended")}</p>}
      {invite && (
        <div className="space-y-4">
          <p className="wrap-anywhere text-foreground text-lg">
            {t("joinText", { name: invite.invited_by, title: invite.title })}
          </p>
          <p className="text-foreground">
            {t("role")}: {t(invite.role as MemberRole)}
          </p>
          {accept.isError && (
            <p className="text-danger" role="alert">
              {t(tripProblem(accept.error))}
            </p>
          )}
          <Button loading={accept.isPending} onClick={() => accept.mutate()}>
            {t("join")}
          </Button>
        </div>
      )}
    </PageLayout>
  );
};

export default JoinTripPage;
