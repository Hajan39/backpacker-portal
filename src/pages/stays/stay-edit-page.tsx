import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SafetyNote, SignInNotice } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { StayForm } from "@/components/stays/stay-form";
import { useAuth } from "@/contexts/auth/auth-context";
import { getStay, getStayHost } from "@/services/stays/stays-service";

const Loading = () => (
  <div className="flex justify-center py-12">
    <LoadingSpinner size="lg" />
  </div>
);

function Change({ stayId, userId }: { stayId: string; userId: string }) {
  const { t } = useTranslation("stays");
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["stays", "edit", stayId, userId],
    queryFn: async () => {
      const [stay, host] = await Promise.all([
        getStay(stayId),
        getStayHost(stayId),
      ]);
      return host?.member_id === userId ? stay : null;
    },
    // What is being written must not be replaced.
    refetchOnWindowFocus: false,
  });
  if (isPending) {
    return <Loading />;
  }
  if (isError) {
    return <LoadFailed onRetry={() => void refetch()} text={t("loadError")} />;
  }
  return data ? (
    <StayForm stay={data} userId={userId} />
  ) : (
    <p className="text-center text-foreground">{t("notFound")}</p>
  );
}

/** A new offer, or a change of the one with this id. */
export const StayEditPage: React.FC<{ stayId?: string }> = ({ stayId }) => {
  const { t } = useTranslation("stays");
  const { currentUser, isSessionReady } = useAuth();

  let content = <Loading />;
  if (isSessionReady && currentUser) {
    content = stayId ? (
      <Change stayId={stayId} userId={currentUser.id} />
    ) : (
      <StayForm userId={currentUser.id} />
    );
  } else if (isSessionReady) {
    content = (
      <SignInNotice
        button={t("signIn")}
        next={stayId ? `/stays/${stayId}/edit` : "/stays/new"}
        text={t("signedOut")}
      />
    );
  }
  const title = t(stayId ? "edit" : "offer");
  return (
    <PageLayout title={title}>
      <SEOHead description={t("subtitle")} noIndex title={title} />
      <div className="mx-auto max-w-2xl space-y-6">
        <SafetyNote>{t("safety")}</SafetyNote>
        {content}
      </div>
    </PageLayout>
  );
};
