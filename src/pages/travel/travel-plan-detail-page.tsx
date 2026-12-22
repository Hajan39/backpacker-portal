import { useAuth } from "@contexts/auth/auth-context";
import { useMessages } from "@contexts/messages/messages-context";
import TravelBasicsForm from "@forms/travel/travel-basics-form";
import TravelItineraryForm from "@forms/travel/travel-itinerary-form";
import TravelParticipantsForm from "@forms/travel/travel-participants-form";
import { TravelService } from "@services/travel/travel-service";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { ConfirmDialog } from "@ui/confirm-dialog";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { PageLayout } from "@/components/common/page-layout";
import { TravelPlanDetailSEO } from "@/components/seo/seo-wrapper";
import { UserService } from "@/services/user/user-service";
import type { TravelItineraryItem, TravelPlan } from "@/types/travel";
import type { UserProfile } from "@/types/user";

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
  const { t } = useTranslation();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [participants, setParticipants] = useState<
    Record<string, UserProfile | null>
  >({});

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
          // Load participant profiles for nicer display
          const ids = p.participant_ids || [];
          if (ids.length > 0) {
            const entries = await Promise.all(
              ids.map(async (id) => {
                try {
                  const prof = await UserService.getProfile(id);
                  return [id, prof] as const;
                } catch {
                  return [id, null] as const;
                }
              })
            );
            const map: Record<string, UserProfile | null> = {};
            for (const [id, prof] of entries) {
              map[id] = prof;
            }
            setParticipants(map);
          } else {
            setParticipants({});
          }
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
      <PageLayout title="Travel Plan">
        <div className="p-6 text-gray-600">Loading…</div>
      </PageLayout>
    );
  }
  if (!plan) {
    return (
      <PageLayout title="Travel Plan">
        <div className="p-6 text-gray-600">Plan not found.</div>
      </PageLayout>
    );
  }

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
      <PageLayout description="Trip details and itinerary" title={plan.title}>
        <div className="mx-auto max-w-3xl space-y-6 p-4">
          <div className="rounded-lg border bg-white p-4">
            <div className="mb-2 font-semibold text-gray-900">Basics</div>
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
                    Back
                  </Button>
                  <Button
                    onClick={() => setConfirmingDelete(true)}
                    variant="secondary"
                  >
                    Delete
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
            <div className="mb-2 font-semibold text-gray-900">Itinerary</div>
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
                    Save itinerary
                  </Button>
                </div>
              </div>
            )}
            {itinerary && itinerary.length === 0 ? (
              <div className="text-gray-600">No items.</div>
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
                        {it.date || ""}
                      </div>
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
                        Remove
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border bg-white p-4">
            <div className="mb-2 font-semibold text-gray-900">Participants</div>
            {isOwner && (
              <div className="mb-3">
                <TravelParticipantsForm
                  onSubmit={async (participantId) => {
                    const list = Array.from(
                      new Set([...(plan.participant_ids || []), participantId])
                    );
                    const updated = await TravelService.updatePlan(
                      plan.id,
                      { participant_ids: list },
                      currentUser
                    );
                    setPlan(updated);
                  }}
                />
              </div>
            )}
            <div className="space-y-2">
              {(plan.participant_ids || []).length === 0 ? (
                <div className="text-gray-600">No participants.</div>
              ) : (
                (plan.participant_ids || []).map((uid) => (
                  <div
                    className="flex items-center justify-between rounded border p-2 text-sm"
                    key={uid}
                  >
                    <span className="text-gray-800">
                      {participants[uid]?.display_name ||
                        participants[uid]?.email ||
                        uid}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          void openOrStartConversation({
                            type: "USER",
                            participant_ids: [uid],
                          }).then(async (convId) => {
                            await navigate({
                              to: "/me/messages",
                              search: { convId },
                            });
                          });
                        }}
                        variant="outline"
                      >
                        Message
                      </Button>
                      {isOwner && (
                        <Button
                          onClick={async () => {
                            const list = (plan.participant_ids || []).filter(
                              (x) => x !== uid
                            );
                            const updated = await TravelService.updatePlan(
                              plan.id,
                              { participant_ids: list },
                              currentUser
                            );
                            setPlan(updated);
                          }}
                          variant="secondary"
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </PageLayout>
    </TravelPlanDetailSEO>
  );
};

export default TravelPlanDetailPage;
