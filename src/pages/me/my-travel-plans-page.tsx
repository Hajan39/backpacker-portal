import { useAuth } from "@contexts/auth/auth-context";
import { TravelService } from "@services/travel/travel-service";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Map as MapIcon, Pencil, Trash2 } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { MyItemsPageLayout } from "@/components/common/my-items-page-layout";
import { InviteNudge } from "@/components/invite/invite-nudge";
import { MyTravelPlansPageSEO } from "@/components/seo/seo-wrapper";
import { TravelPlanCard } from "@/components/travel/travel-plan-card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { refresh } from "@/settings/refresh";
import type { TravelPlan } from "@/types/travel";

const MyTravelPlansPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const {
    data: plans = [],
    isLoading: loading,
    isError,
    refetch,
  } = useQuery<TravelPlan[], Error>({
    queryKey: ["my-travel-plans", currentUser?.id],
    queryFn: () => TravelService.getMyPlans(currentUser!),
    enabled: isSessionReady && !!currentUser,
  });

  useEffect(() => {
    if (isSessionReady && !currentUser) {
      navigate({ to: "/" });
    }
  }, [currentUser, navigate, isSessionReady]);

  const handleDeletePlan = async (planId: string) => {
    setDeleteError(null);
    try {
      await TravelService.deletePlan(planId, currentUser);
      refresh(queryClient, "trips");
    } catch (error) {
      console.error("Failed to delete travel plan:", error);
      setDeleteError(
        t(
          "travel.delete.error",
          "Failed to delete travel plan. Please try again."
        )
      );
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <MyTravelPlansPageSEO>
      <MyItemsPageLayout
        createLabel={t("travel.actions.create", "Create Plan")}
        emptyIcon={MapIcon}
        emptyTitle={t("travel.my.emptyTitle", "No travel plans")}
        error={isError ? t("error.loadFailed") : null}
        heroBadge={t("travel.my.badge", "Your Journeys")}
        isEmpty={plans.length === 0}
        isLoading={loading}
        onCreateClick={() => navigate({ to: "/me/travel/create" })}
        onRetry={() => refetch()}
        title={t("travel.my.title", "My Travel Plans")}
      >
        {deleteError && <ErrorMessage className="mb-4" message={deleteError} />}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {plans.map((plan: TravelPlan) => (
            <div className="flex flex-col gap-2" key={plan.id}>
              <TravelPlanCard plan={plan} />
              <div className="flex gap-2">
                <Button asChild className="flex-1" variant="outline">
                  <Link params={{ id: plan.id }} to="/me/travel/$id">
                    <Pencil aria-hidden="true" className="mr-2 size-4" />
                    {t("common.edit", "Edit")}
                  </Link>
                </Button>
                <Button
                  aria-label={`${t("common.delete", "Delete")}: ${plan.title}`}
                  className="text-danger hover:bg-danger-soft hover:text-danger"
                  onClick={() => setDeleting(plan.id)}
                  size="icon"
                  title={t("common.delete", "Delete")}
                  type="button"
                  variant="ghost"
                >
                  <Trash2 aria-hidden="true" className="size-5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
        <InviteNudge />
        <ConfirmDialog
          confirmLabel={t("common.delete", "Delete")}
          onConfirm={() => deleting && void handleDeletePlan(deleting)}
          onOpenChange={(open) => !open && setDeleting(null)}
          open={deleting !== null}
          title={t("travel.delete.confirm")}
          variant="destructive"
        />
      </MyItemsPageLayout>
    </MyTravelPlansPageSEO>
  );
};

export default MyTravelPlansPage;
