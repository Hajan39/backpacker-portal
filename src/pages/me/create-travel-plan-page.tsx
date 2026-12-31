import { useAuth } from "@contexts/auth/auth-context";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { TravelPlanForm } from "@/components/forms/travel/travel-plan-form";
import { CreateTravelPlanPageSEO } from "@/components/seo/seo-wrapper";
import { Button } from "@/components/ui/button";
import { clearDraft } from "@/hooks/use-draft";
import { TravelService } from "@/services/travel/travel-service";
import { refresh } from "@/settings/refresh";
import type {
  CreateTravelPlanData,
  UpdateTravelPlanData,
} from "@/types/travel";

const DRAFT = "plan";

const CreateTravelPlanPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, isSessionReady } = useAuth();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [cause, setCause] = useState<unknown>(null);

  useEffect(() => {
    if (isSessionReady && !currentUser) {
      navigate({ to: "/me/travel" });
    }
  }, [currentUser, navigate, isSessionReady]);

  const handleSubmit = async (
    data:
      | Omit<
          CreateTravelPlanData,
          "owner_id" | "created_at" | "updated_at" | "id"
        >
      | UpdateTravelPlanData
  ) => {
    if (!currentUser) {
      throw new Error(
        t(
          "travel.create.loginRequired",
          "You must be logged in to create a travel plan"
        )
      );
    }

    // Ensure owner_id is set
    const planData: CreateTravelPlanData = {
      title: data.title!,
      destinations: data.destinations,
      start_date: data.start_date,
      end_date: data.end_date,
      notes: data.notes,
      visibility: data.visibility as string,
      participant_ids: data.participant_ids,
      itinerary: data.itinerary,
      owner_id: currentUser.id,
    };

    setSaving(true);
    setFormError(null);
    try {
      const created = await TravelService.createPlan(planData, currentUser);
      clearDraft(DRAFT, currentUser.id);
      refresh(queryClient, "trips");

      // Navigate to the created plan
      navigate({
        to: "/travel/$planId",
        params: { planId: created.id },
      });
    } catch (err) {
      console.error("Failed to create travel plan:", err);
      setCause(err);
      setFormError(
        t(
          "travel.create.error",
          "Could not create the travel plan. Please try again."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (currentUser) {
      clearDraft(DRAFT, currentUser.id);
    }
    navigate({ to: "/me/travel" });
  };

  if (!currentUser) {
    return null;
  }

  return (
    <CreateTravelPlanPageSEO>
      <PageLayout
        maxWidth="lg"
        title={t("travel.create.pageTitle", "Create New Travel Plan")}
      >
        {/* Back Button */}
        <Button
          className="-mt-3 mb-2 -ml-4 flex items-center gap-2"
          onClick={() => navigate({ to: "/me/travel" })}
          variant="ghost"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("travel.backToPlans", "Back to Travel Plans")}
        </Button>

        {/* Form */}
        <TravelPlanForm
          cancelLabel={t("common.cancel", "Cancel")}
          cause={cause}
          draftName={DRAFT}
          error={formError}
          loading={saving}
          onCancel={handleCancel}
          onSubmit={handleSubmit}
          submitLabel={t("travel.create.create", "Create Plan")}
        />
      </PageLayout>
    </CreateTravelPlanPageSEO>
  );
};

export default CreateTravelPlanPage;
