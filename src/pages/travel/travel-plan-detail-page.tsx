import { useAuth } from "@contexts/auth/auth-context";
import { useMessages } from "@contexts/messages/messages-context";
import TravelBasicsForm from "@forms/travel/travel-basics-form";
import {
  PlanConflictError,
  TravelService,
} from "@services/travel/travel-service";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { ConfirmDialog } from "@ui/confirm-dialog";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ErrorMessage } from "@/components/common/error-message";
import { LoadFailed } from "@/components/common/load-failed";
import { PageLayout } from "@/components/common/page-layout";
import { SafetyNote } from "@/components/meet/meet-ui";
import { TravelPlanDetailSEO } from "@/components/seo/seo-wrapper";
import { PlanBudget } from "@/components/travel/plan-budget";
import { PlanHistory } from "@/components/travel/plan-history";
import { PlanLinks } from "@/components/travel/plan-links";
import { PlanPeople } from "@/components/travel/plan-people";
import { PlanRides } from "@/components/travel/plan-rides";
import { PlanStops } from "@/components/travel/plan-stops";
import { TripContactForm } from "@/components/travel/trip-contact-form";
import { AuthorBox } from "@/components/user/author-box";
import { planMembers } from "@/services/travel/trip-service";
import { isFeatureEnabled } from "@/settings/features";
import { refresh } from "@/settings/refresh";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mb-3 font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

const TravelPlanDetailPage: React.FC = () => {
  const { planId } = useParams({ from: "/travel/$planId" });
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { openOrStartConversation } = useMessages();
  const { t, i18n } = useTranslation(["translation", "rides"]);
  const { t: tt } = useTranslation("trips");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const me = currentUser?.id;

  const {
    data: plan,
    isPending,
    isError,
    refetch,
  } = useQuery({
    // A private plan is there for some and not for others.
    queryKey: ["trip", planId, "plan", me],
    queryFn: () => TravelService.getById(planId),
    enabled: isSessionReady,
    retry: 1,
  });
  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ["trip", planId, "members"],
    queryFn: () => planMembers(planId),
    enabled: Boolean(plan && me),
  });

  if (isError) {
    return (
      <PageLayout title={t("travel.detail.title", "Travel Plan")}>
        <LoadFailed onRetry={() => void refetch()} />
      </PageLayout>
    );
  }

  if (isPending || !plan) {
    return (
      <PageLayout title={t("travel.detail.title", "Travel Plan")}>
        <div className="p-6 text-muted-foreground">
          {isPending
            ? t("common.loading", "Loading...")
            : t("travel.detail.notFound", "Plan not found.")}
        </div>
      </PageLayout>
    );
  }

  const isOwner = plan.owner_id === me;
  const role = members.find(({ user_id }) => user_id === me)?.role;
  const isMember = isOwner || Boolean(role);
  const dates = [plan.start_date, plan.end_date]
    .map((date) =>
      date ? new Date(date).toLocaleDateString(i18n.resolvedLanguage) : ""
    )
    .filter(Boolean)
    .join(" – ");
  const refreshPlan = () =>
    queryClient.invalidateQueries({ queryKey: ["trip", planId] });

  const handleDelete = async () => {
    setError(null);
    try {
      await TravelService.deletePlan(plan.id, currentUser);
    } catch (err) {
      console.error("Failed to delete travel plan:", err);
      setError(
        t(
          "travel.delete.error",
          "Failed to delete travel plan. Please try again."
        )
      );
      return;
    }
    refresh(queryClient, "trips");
    navigate({ to: "/travel" });
  };

  return (
    <TravelPlanDetailSEO
      description={plan.notes || "Travel plan details and itinerary."}
      destinations={plan.destinations ?? []}
      noIndex={plan.visibility !== "PUBLIC"}
      title={plan.title}
    >
      <PageLayout title={plan.title}>
        <div className="mx-auto max-w-3xl space-y-6 p-4">
          <Section title={t("travel.detail.basics", "Basics")}>
            {(dates || Boolean(plan.destinations?.length)) && (
              <p className="mb-3 text-foreground">
                {[plan.destinations?.join(" → "), dates]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {isOwner ? (
              <div className="space-y-4">
                <TravelBasicsForm
                  initialData={{
                    title: plan.title,
                    notes: plan.notes ?? "",
                    visibility:
                      plan.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE",
                  }}
                  // A version written in another tab replaces the form.
                  key={plan.updated_at}
                  onSubmit={async (data) => {
                    setError(null);
                    try {
                      await TravelService.updatePlan(
                        plan.id,
                        data,
                        currentUser,
                        plan.updated_at
                      );
                      toast.success(tt("saved"));
                      await refreshPlan();
                    } catch (err) {
                      setError(
                        tt(
                          err instanceof PlanConflictError
                            ? "planChanged"
                            : "failed"
                        )
                      );
                    }
                  }}
                />
                <p className="text-muted-foreground text-sm">
                  {tt("visibilityHint")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => navigate({ to: "/travel" })}
                    variant="outline"
                  >
                    {t("common.back", "Back")}
                  </Button>
                  <Button
                    onClick={() =>
                      navigate({
                        to: "/me/travel/$id",
                        params: { id: plan.id },
                      })
                    }
                    variant="outline"
                  >
                    {t("travel.actions.edit")}
                  </Button>
                  <Button
                    onClick={() => setConfirmingDelete(true)}
                    variant="secondary"
                  >
                    {t("common.delete", "Delete")}
                  </Button>
                </div>
                {error && <ErrorMessage message={error} />}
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
              <div className="whitespace-pre-wrap text-foreground">
                {plan.notes || "—"}
              </div>
            )}
          </Section>

          {!(isMember || membersLoading) && plan.owner_id && (
            <div className="empty:hidden">
              <AuthorBox
                title={t("travelLogs.detail.author")}
                userId={plan.owner_id}
              />
            </div>
          )}

          <Section title={t("travel.create.itinerary", "Itinerary")}>
            <PlanStops
              canEdit={isOwner || role === "editor"}
              live={isMember}
              planId={plan.id}
            />
          </Section>

          {isMember && isFeatureEnabled("rides") && (
            <Section title={t("rides:title")}>
              <PlanRides
                canEdit={isOwner}
                planId={plan.id}
                startDate={plan.start_date}
              />
            </Section>
          )}

          {isMember && (
            <Section title={tt("budget.title")}>
              <PlanBudget canEdit={isOwner} planId={plan.id} />
            </Section>
          )}

          {isMember && (
            <Section title={tt("people")}>
              <ConfirmDialog
                confirmLabel={t("travel.leave")}
                onConfirm={() => {
                  TravelService.leavePlan(plan.id)
                    .then(() => navigate({ to: "/travel" }))
                    .then(() => refresh(queryClient, "trips"))
                    .catch(() => toast.error(t("travel.leaveFailed")));
                }}
                onOpenChange={setConfirmingLeave}
                open={confirmingLeave}
                title={t("travel.leaveQuestion")}
                variant="destructive"
              />
              <PlanPeople
                actions={(id) =>
                  id === me ? (
                    <Button
                      onClick={() => setConfirmingLeave(true)}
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
                isOwner={isOwner}
                planId={plan.id}
              />
            </Section>
          )}

          {isOwner && (
            <>
              <Section title={tt("links")}>
                <PlanLinks planId={plan.id} />
              </Section>
              <Section title={tt("contact")}>
                <div className="space-y-4">
                  <SafetyNote>{tt("noWatch")}</SafetyNote>
                  <TripContactForm planId={plan.id} />
                  {isFeatureEnabled("safety") && (
                    <Link
                      className="inline-flex min-h-11 items-center font-medium text-primary underline"
                      to="/safety"
                    >
                      {tt("safety")}
                    </Link>
                  )}
                </div>
              </Section>
            </>
          )}

          {isMember && <PlanHistory planId={plan.id} />}
        </div>
      </PageLayout>
    </TravelPlanDetailSEO>
  );
};

export default TravelPlanDetailPage;
