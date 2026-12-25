import { useAuth } from "@contexts/auth/auth-context";
import {
  PlanConflictError,
  TravelService,
} from "@services/travel/travel-service";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { ArrowLeft } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { PageLayout } from "@/components/common/page-layout";
import {
  TravelPlanForm,
  travelPlanToFormData,
} from "@/components/forms/travel/travel-plan-form";
import { SEOHead } from "@/components/seo/seo-head";
import { Card, CardContent } from "@/components/ui/card";
import { Route } from "@/routes/me/travel/$id";
import type {
  CreateTravelPlanData,
  TravelPlan,
  UpdateTravelPlanData,
} from "@/types/travel";

const EditTravelPlanPage: React.FC = () => {
  const { t } = useTranslation(["translation", "trips"]);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const { id: planId } = Route.useParams();

  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    data,
    isLoading: loading,
    isError,
  } = useQuery<TravelPlan | null, Error>({
    queryKey: ["travel-plan", planId],
    queryFn: () => TravelService.getById(planId),
  });

  useEffect(() => {
    if (data) {
      setPlan(data);
    }
  }, [data]);

  const handleSubmit = async (
    data:
      | Omit<
          CreateTravelPlanData,
          "owner_id" | "created_at" | "updated_at" | "id"
        >
      | UpdateTravelPlanData
  ) => {
    if (!(currentUser && plan)) {
      throw new Error(
        t(
          "travel.edit.notAllowed",
          "You must be logged in and own this plan to edit it"
        )
      );
    }

    setSaving(true);
    setFormError(null);

    try {
      const updated = await TravelService.updatePlan(
        plan.id,
        data as UpdateTravelPlanData,
        currentUser,
        plan.updated_at
      );
      setPlan(updated);
      queryClient.setQueryData(["travel-plan", planId], updated);
      void queryClient.invalidateQueries({ queryKey: ["trip", planId] });
      navigate({ to: "/me/travel" });
    } catch (err) {
      console.error(err);
      setFormError(
        err instanceof PlanConflictError
          ? t("trips:planChanged")
          : t("travel.edit.updateError", "Failed to update travel plan")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    navigate({ to: "/me/travel" });
  };

  if (loading) {
    return (
      <PageLayout title={t("travel.edit.title", "Edit Travel Plan")}>
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">
            {t("common.loading", "Loading...")}
          </p>
        </div>
      </PageLayout>
    );
  }

  if (isError) {
    return (
      <PageLayout title={t("travel.edit.title", "Edit Travel Plan")}>
        <Card>
          <CardContent className="pt-6">
            <ErrorMessage
              message={t("travel.edit.loadError", "Failed to load travel plan")}
            />
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (!plan) {
    return (
      <PageLayout title={t("travel.edit.title", "Edit Travel Plan")}>
        <Card>
          <CardContent className="pt-6">
            <ErrorMessage
              message={t("travel.edit.notFound", "Travel plan not found.")}
            />
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (!currentUser) {
    return (
      <PageLayout title={t("travel.edit.title", "Edit Travel Plan")}>
        <Card>
          <CardContent className="pt-6">
            <ErrorMessage
              message={t(
                "travel.edit.loginRequired",
                "You must be logged in to edit travel plans."
              )}
            />
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (plan.owner_id !== currentUser.id) {
    return (
      <PageLayout title={t("travel.edit.title", "Edit Travel Plan")}>
        <Card>
          <CardContent className="pt-6">
            <ErrorMessage
              message={t(
                "travel.edit.notOwner",
                "You don't have permission to edit this travel plan."
              )}
            />
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      maxWidth="lg"
      title={t("travel.edit.pageTitle", "Edit: {{title}}", {
        title: plan.title,
      })}
    >
      <SEOHead
        description="Edit your travel plan."
        noIndex={true}
        title="Edit Travel Plan"
      />
      {/* Back Button */}
      <Button
        className="mb-6 flex items-center gap-2"
        onClick={() => navigate({ to: "/me/travel" })}
        variant="ghost"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("travel.backToPlans", "Back to Travel Plans")}
      </Button>

      {/* Error Display */}
      {formError && (
        <div className="mb-4 rounded-lg border border-danger-line bg-danger-soft p-4 text-danger">
          {formError}
        </div>
      )}

      {/* Form */}
      <TravelPlanForm
        cancelLabel={t("common.cancel", "Cancel")}
        editing
        error={formError}
        initialValues={travelPlanToFormData(plan)}
        loading={saving}
        onCancel={handleCancel}
        onSubmit={handleSubmit}
        submitLabel={t("common.save", "Save Changes")}
      />
    </PageLayout>
  );
};

export default EditTravelPlanPage;
