import { useAuth } from "@contexts/auth/auth-context";
import { useMessages } from "@contexts/messages/messages-context";
import TravelBasicsForm from "@forms/travel/travel-basics-form";
import TravelItineraryForm from "@forms/travel/travel-itinerary-form";
import { TravelService } from "@services/travel/travel-service";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { ConfirmDialog } from "@ui/confirm-dialog";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ErrorMessage } from "@/components/common/error-message";
import { PageLayout } from "@/components/common/page-layout";
import { TravelPlanDetailSEO } from "@/components/seo/seo-wrapper";
import { PlanParticipants } from "@/components/travel/plan-participants";
import type { TravelItineraryItem, TravelPlan } from "@/types/travel";

const TravelPlanDetailPage: React.FC = () => {
  const { planId } = useParams({ from: "/travel/$planId" });
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [itinerary, setItinerary] = useState<TravelPlan["itinerary"]>([]);
  const [visibility, setVisibility] = useState<"PRIVATE" | "PUBLIC">("PRIVATE");
  const { openOrStartConversation } = useMessages();
  const { t, i18n } = useTranslation();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isOwner = useMemo(
    () => plan && currentUser && plan.owner_id === currentUser.id,
    [plan, currentUser]
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const p = await TravelService.getById(planId);
        setPlan(p);
        if (p) {
          setTitle(p.title);
          setNotes(p.notes || "");
          setItinerary(p.itinerary || []);
          setVisibility((p.visibility as "PRIVATE" | "PUBLIC") || "PRIVATE");
        }
      } catch (error) {
        console.error("Error loading travel plan:", error);
        setPlan(null);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [planId]);

  if (loading) {
    return (
      <PageLayout title={t("travel.detail.title", "Travel Plan")}>
        <div className="p-6 text-gray-600">
          {t("common.loading", "Loading...")}
        </div>
      </PageLayout>
    );
  }
  if (!plan) {
    return (
      <PageLayout title={t("travel.detail.title", "Travel Plan")}>
        <div className="p-6 text-gray-600">
          {t("travel.detail.notFound", "Plan not found.")}
        </div>
      </PageLayout>
    );
  }

  const dates = [plan.start_date, plan.end_date]
    .map((date) =>
      date ? new Date(date).toLocaleDateString(i18n.resolvedLanguage) : ""
    )
    .filter(Boolean)
    .join(" – ");

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await TravelService.deletePlan(plan.id, currentUser);
    } catch (error) {
      console.error("Failed to delete travel plan:", error);
      setDeleteError(
        t(
          "travel.delete.error",
          "Failed to delete travel plan. Please try again."
        )
      );
      return;
    }
    navigate({ to: "/travel" });
  };

  return (
    <TravelPlanDetailSEO
      description={plan.notes || "Travel plan details and itinerary."}
      destinations={plan.destinations ?? []}
      title={plan.title}
    >
      <PageLayout
        description={t(
          "travel.detail.description",
          "Trip details and itinerary"
        )}
        title={plan.title}
      >
        <div className="mx-auto max-w-3xl space-y-6 p-4">
          <div className="rounded-lg border bg-white p-4">
            <div className="mb-2 font-semibold text-gray-900">
              {t("travel.detail.basics", "Basics")}
            </div>
            {(dates || Boolean(plan.destinations?.length)) && (
              <p className="mb-3 text-gray-700">
                {[plan.destinations?.join(" → "), dates]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {isOwner ? (
              <div className="space-y-4">
                <TravelBasicsForm
                  initialData={{ title, notes, visibility }}
                  onSubmit={async (data) => {
                    const updated = await TravelService.updatePlan(
                      plan.id,
                      { ...data, itinerary },
                      currentUser
                    );
                    setPlan(updated);
                    setTitle(data.title);
                    setNotes(data.notes);
                    setVisibility(data.visibility);
                  }}
                />
                <div className="flex gap-2">
                  <Button
                    onClick={() => navigate({ to: "/travel" })}
                    variant="outline"
                  >
                    {t("common.back", "Back")}
                  </Button>
                  <Button
                    onClick={() => setConfirmingDelete(true)}
                    variant="secondary"
                  >
                    {t("common.delete", "Delete")}
                  </Button>
                </div>
                {deleteError && <ErrorMessage message={deleteError} />}
                <ConfirmDialog
                  confirmLabel={t("common.delete", "Delete")}
                  onConfirm={handleDelete}
                  onOpenChange={setConfirmingDelete}
                  open={confirmingDelete}
                  title={t(
                    "travel.delete.confirm",
                    "Are you sure you want to delete this travel plan?"
                  )}
                  variant="destructive"
                />
              </div>
            ) : (
              <div className="whitespace-pre-wrap text-gray-700">
                {plan.notes || "—"}
              </div>
            )}
          </div>

          <div className="rounded-lg border bg-white p-4">
            <div className="mb-2 font-semibold text-gray-900">
              {t("travel.create.itinerary", "Itinerary")}
            </div>
            {isOwner && (
              <div className="mb-3">
                <TravelItineraryForm
                  onSubmit={(item) => {
                    setItinerary((prev) => [...(prev || []), item]);
                  }}
                />
                <div className="mt-2">
                  <Button
                    onClick={async () => {
                      const updated = await TravelService.updatePlan(
                        plan.id,
                        { itinerary },
                        currentUser
                      );
                      setPlan(updated);
                    }}
                    variant="outline"
                  >
                    {t("travel.detail.saveItinerary", "Save itinerary")}
                  </Button>
                </div>
              </div>
            )}
            {itinerary && itinerary.length === 0 ? (
              <div className="text-gray-600">
                {t("travel.detail.noItems", "No items.")}
              </div>
            ) : (
              <div className="space-y-2">
                {itinerary.map((it) => (
                  <div
                    className="flex items-center justify-between rounded border p-2"
                    key={it.id}
                  >
                    <div className="text-gray-800">
                      <div className="font-medium">{it.title}</div>
                      <div className="text-gray-500 text-sm">
                        {[it.date, it.location].filter(Boolean).join(" · ")}
                      </div>
                      {it.note && (
                        <div className="text-gray-700 text-sm">{it.note}</div>
                      )}
                    </div>
                    {isOwner && (
                      <Button
                        onClick={() =>
                          setItinerary((prev) =>
                            prev?.filter(
                              (x: TravelItineraryItem) => x.id !== it.id
                            )
                          )
                        }
                        variant="secondary"
                      >
                        {t("common.remove", "Remove")}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border bg-white p-4">
            <h2 className="mb-2 font-semibold text-gray-900">
              {t("travel.create.participants", "Participants")}
            </h2>
            <PlanParticipants
              actions={(id) =>
                id === currentUser?.id ? (
                  <Button
                    onClick={() => {
                      TravelService.leavePlan(plan.id)
                        .then(() => navigate({ to: "/travel" }))
                        .catch(() => toast.error(t("common.error")));
                    }}
                    size="sm"
                    variant="outline"
                  >
                    {t("travel.leave")}
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      void openOrStartConversation({
                        type: "USER",
                        participant_ids: [id],
                      })
                        .then((convId) =>
                          navigate({ to: "/me/messages", search: { convId } })
                        )
                        .catch(() => toast.error(t("messages.sendFailed")));
                    }}
                    size="sm"
                    variant="outline"
                  >
                    {t("listings.message", "Message")}
                  </Button>
                )
              }
              ids={plan.participant_ids ?? []}
              onChange={
                isOwner
                  ? async (ids) => {
                      setPlan(
                        await TravelService.updatePlan(
                          plan.id,
                          { participant_ids: ids },
                          currentUser
                        )
                      );
                    }
                  : undefined
              }
            />
          </div>
        </div>
      </PageLayout>
    </TravelPlanDetailSEO>
  );
};

export default TravelPlanDetailPage;
