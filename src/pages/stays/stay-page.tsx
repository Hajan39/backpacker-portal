import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { ListingPhotos } from "@/components/listings/listing-photos";
import {
  MessageButton,
  SafetyNote,
  SignInNotice,
} from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import {
  isOnSite,
  StayFacts,
  StayPerks,
  WorkNote,
} from "@/components/stays/stay-parts";
import { ReportButton } from "@/components/trust/report-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { MemberAvatar } from "@/components/user/member-avatar";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  deleteStay,
  endStay,
  getStay,
  getStayHost,
  type Stay,
  type StayHost,
} from "@/services/stays/stays-service";
import { countryName } from "@/utils/country-names";
import { formatDay } from "@/utils/local-date";

function OwnerSide({ stay, userId }: { stay: Stay; userId: string }) {
  const { t, i18n } = useTranslation("stays");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const failed = () => toast.error(t("errors.generic"));
  const end = useMutation({
    mutationFn: () => endStay(stay.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["stays"] }),
    onError: failed,
  });
  const remove = useMutation({
    mutationFn: () => deleteStay(stay, userId),
    onSuccess: async () => {
      await navigate({ to: "/stays" });
      await queryClient.invalidateQueries({ queryKey: ["stays"] });
    },
    onError: failed,
  });
  const open = isOnSite(stay);
  return (
    <section className="space-y-3">
      <p className="text-foreground">
        {open
          ? t("listedUntil", {
              date: formatDay(stay.listed_until, i18n.resolvedLanguage),
            })
          : t("ended")}
      </p>
      <p className="text-muted-foreground text-sm">{t("renewHint")}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link params={{ stayId: stay.id }} to="/stays/$stayId/edit">
            {t("edit")}
          </Link>
        </Button>
        {open && (
          <Button
            loading={end.isPending}
            onClick={() => end.mutate()}
            variant="outline"
          >
            {t("end")}
          </Button>
        )}
        <Button
          loading={remove.isPending}
          onClick={() => setConfirming(true)}
          variant="destructive"
        >
          {t("delete")}
        </Button>
      </div>
      <ConfirmDialog
        cancelLabel={t("translation:common.back")}
        confirmLabel={t("delete")}
        description={t("deleteConfirm.text")}
        onConfirm={() => remove.mutate()}
        onOpenChange={setConfirming}
        open={confirming}
        title={t("deleteConfirm.title")}
        variant="destructive"
      />
    </section>
  );
}

function Host({ stay, host }: { stay: Stay; host: StayHost }) {
  const { t } = useTranslation("stays");
  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-foreground text-xl">{t("host")}</h2>
      <div className="flex min-w-0 items-center gap-3">
        <MemberAvatar name={host.name} photo={host.picture} />
        <Link
          className="wrap-anywhere inline-flex min-h-11 min-w-0 items-center font-semibold text-primary underline underline-offset-2"
          params={{ uid: host.member_id }}
          to="/users/$uid"
        >
          {host.name}
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <MessageButton memberId={host.member_id} />
        <ReportButton id={stay.id} type="stay" />
      </div>
    </section>
  );
}

function Detail({ stayId, userId }: { stayId: string; userId?: string }) {
  const { t, i18n } = useTranslation("stays");
  const query = useQuery({
    queryKey: ["stays", "detail", stayId, userId],
    queryFn: async () => {
      const stay = await getStay(stayId);
      return stay && { stay, host: userId ? await getStayHost(stay.id) : null };
    },
  });
  if (query.isPending) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  if (query.isError && query.data === undefined) {
    return (
      <LoadFailed onRetry={() => void query.refetch()} text={t("loadError")} />
    );
  }
  if (!query.data) {
    return <p className="text-center text-foreground">{t("notFound")}</p>;
  }
  const { stay, host } = query.data;
  const mine = host?.member_id === userId;
  return (
    <>
      {stay.photos.length > 0 && (
        <Card className="gap-0 overflow-hidden py-0">
          <ListingPhotos photos={stay.photos} title={stay.title} />
        </Card>
      )}
      <Card className="gap-4 p-4 sm:p-6">
        <div>
          <p className="font-medium text-primary text-sm">
            {t(stay.kind === "work" ? "kinds.work" : "kinds.free")}
          </p>
          <h2 className="wrap-anywhere font-semibold text-2xl text-foreground">
            {stay.title}
          </h2>
          <p className="wrap-anywhere text-muted-foreground">
            {stay.town}, {countryName(stay.country_code, i18n.resolvedLanguage)}
          </p>
        </div>
        <p className="wrap-anywhere whitespace-pre-line text-foreground">
          {stay.description}
        </p>
        <StayPerks perks={stay.perks} />
        <StayFacts stay={stay} />
        {stay.tasks && (
          <div>
            <h3 className="font-semibold text-foreground text-lg">
              {t("form.tasks")}
            </h3>
            <p className="wrap-anywhere whitespace-pre-line text-foreground">
              {stay.tasks}
            </p>
          </div>
        )}
      </Card>
      {stay.kind === "work" && <WorkNote country={stay.country_code} />}
      {!userId && (
        <SignInNotice
          button={t("signIn")}
          next={`/stays/${stay.id}`}
          text={t("signInToWrite")}
        />
      )}
      {userId && mine && <OwnerSide stay={stay} userId={userId} />}
      {host && !mine && <Host host={host} stay={stay} />}
    </>
  );
}

export const StayPage: React.FC = () => {
  const { stayId } = useParams({ from: "/stays/$stayId" });
  const { t } = useTranslation("stays");
  const { currentUser, isSessionReady } = useAuth();
  return (
    <PageLayout title={t("title")}>
      <SEOHead description={t("subtitle")} noIndex title={t("title")} />
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
          to="/stays"
        >
          {t("all")}
        </Link>
        {isSessionReady && <Detail stayId={stayId} userId={currentUser?.id} />}
        <SafetyNote>{t("safety")}</SafetyNote>
      </div>
    </PageLayout>
  );
};
