import { useQuery } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SafetyNote, SignInNotice } from "@/components/meet/meet-ui";
import { SpotForm } from "@/components/outdoors/spot-form";
import { SEOHead } from "@/components/seo/seo-head";
import { useAuth } from "@/contexts/auth/auth-context";
import { START, viewFrom } from "@/services/outdoors/outdoor-places";
import { getSpot, getSpotAuthor } from "@/services/outdoors/spots-service";

export type SpotEditSearch = { at?: string; spot?: string };

const CLOSE = 15;

const Loading = () => (
  <div className="flex justify-center py-12">
    <LoadingSpinner size="lg" />
  </div>
);

function Change({ id, userId }: { id: string; userId: string }) {
  const { t } = useTranslation("outdoors");
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["spots", "edit", id, userId],
    queryFn: async () => {
      const [spot, author] = await Promise.all([
        getSpot(id),
        getSpotAuthor(id),
      ]);
      return author?.member_id === userId ? spot : null;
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
    <SpotForm
      spot={data}
      start={{ lat: data.lat, lng: data.lng, zoom: CLOSE }}
      userId={userId}
    />
  ) : (
    <p className="text-center text-foreground">{t("spot.missing")}</p>
  );
}

/** A new place outdoors, or a change of one. */
export const SpotEditPage: React.FC = () => {
  const { t } = useTranslation(["outdoors", "stays"]);
  const { at, spot }: SpotEditSearch = useSearch({ from: "/stays/spot" });
  const { currentUser, isSessionReady } = useAuth();

  let content = <Loading />;
  if (isSessionReady && currentUser) {
    content = spot ? (
      <Change id={spot} userId={currentUser.id} />
    ) : (
      <SpotForm start={viewFrom(at) ?? START} userId={currentUser.id} />
    );
  } else if (isSessionReady) {
    const search = new URLSearchParams({
      ...(at && { at }),
      ...(spot && { spot }),
    }).toString();
    content = (
      <SignInNotice
        button={t("stays:signIn")}
        next={`/stays/spot${search && `?${search}`}`}
        text={t("spot.signedOut")}
      />
    );
  }
  const title = t(spot ? "spot.edit" : "spot.add");
  return (
    <PageLayout title={title}>
      <SEOHead description={t("subtitle")} noIndex title={title} />
      <div className="mx-auto max-w-2xl space-y-6">
        <SafetyNote>{t("spot.intro")}</SafetyNote>
        {content}
      </div>
    </PageLayout>
  );
};
