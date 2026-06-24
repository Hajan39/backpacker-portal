import { useAuth } from "@contexts/auth/auth-context";
import { TravelService } from "@services/travel/travel-service";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Calendar,
  Compass,
  Edit,
  Eye,
  EyeOff,
  Globe,
  Map as MapIcon,
  MapPin,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import type React from "react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { Button } from "@/components/ui/button";
import type { TravelPlan } from "@/types/travel";
import { MyTravelPlansPageSEO } from "../../components/seo/seo-wrapper";

const MyTravelPlansPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();
  const {
    data: plans = [],
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useQuery<TravelPlan[], Error>({
    queryKey: ["my-travel-plans", currentUser?.id],
    queryFn: () => TravelService.getMyPlans(currentUser!),
    enabled: isSessionReady && !!currentUser,
  });

  useEffect(() => {
    if (!currentUser) {
      navigate({ to: "/" });
    }
  }, [currentUser, navigate]);

  const formatDate = (dateString?: string) => {
    if (!dateString) {
      return "—";
    }
    return new Date(dateString).toLocaleDateString();
  };

  const handleDeletePlan = async (planId: string) => {
    if (
      // biome-ignore lint/suspicious/noAlert: simple user confirmation
      !confirm(
        t(
          "travel.delete.confirm",
          "Are you sure you want to delete this travel plan?"
        )
      )
    ) {
      return;
    }

    try {
      await TravelService.deletePlan(planId, currentUser);
      // Refetch data to update the list
      refetch();
    } catch (error) {
      console.error("Failed to delete travel plan:", error);
      // biome-ignore lint/suspicious/noAlert: simple error feedback
      alert(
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
      <PageLayout
        description={t(
          "travel.my.description",
          "Manage your travel plans and itineraries"
        )}
        heroAnimatedIcons={[
          {
            icon: MapIcon,
            position: "left-10 top-10",
            animation: "float-slow",
          },
          {
            icon: Compass,
            position: "right-20 top-20",
            animation: "float-delayed",
          },
          { icon: Globe, position: "left-20 bottom-20", animation: "float" },
          {
            icon: Calendar,
            position: "right-10 bottom-10",
            animation: "float-slow",
          },
        ]}
        heroBadge={t("travel.my.badge", "Your Journeys")}
        maxWidth="2xl"
        title={t("travel.my.title", "My Travel Plans")}
        useHeroMode={true}
      >
        {/* Header with Create Button */}
        <div className="mb-6 flex items-center justify-end">
          <Button
            className="flex items-center gap-2"
            onClick={() => navigate({ to: "/me/travel/create" })}
          >
            <Plus className="h-5 w-5" />
            {t("travel.actions.create", "Create Plan")}
          </Button>
        </div>

        {/* Error State */}
        {isError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            {(error as Error)?.message ||
              t("common.error", "Something went wrong")}
            <button
              className="ml-3 underline"
              onClick={() => refetch()}
              type="button"
            >
              {t("common.retry", "Retry")}
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
            <span className="ml-3 text-gray-600">
              {t("common.loading", "Loading...")}
            </span>
          </div>
        )}

        {/* Content */}
        {!loading &&
          (plans.length === 0 ? (
            <EmptyState
              action={{
                label: t("travel.actions.create", "Create Plan"),
                onClick: () => navigate({ to: "/me/travel/create" }),
              }}
              description={t(
                "travel.my.empty",
                "You don't have any travel plans yet."
              )}
              icon={MapIcon}
              title={t("travel.my.emptyTitle", "No travel plans")}
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {plans.map((plan: TravelPlan) => (
                <div
                  className="group relative rounded-xl border bg-white p-4 shadow-sm transition-all hover:shadow-md"
                  key={plan.id}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {plan.visibility === "PUBLIC" ? (
                        <Eye className="h-4 w-4 text-green-600" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-gray-600" />
                      )}
                      <span
                        className={`font-medium text-xs ${
                          plan.visibility === "PUBLIC"
                            ? "text-green-600"
                            : "text-gray-600"
                        }`}
                      >
                        {plan.visibility === "PUBLIC"
                          ? t("travel.visibility.public", "Public")
                          : t("travel.visibility.private", "Private")}
                      </span>
                    </div>
                    <div className="flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                      <Link
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        params={{ id: plan.id }}
                        title={t("travel.actions.edit", "Edit plan")}
                        to="/me/travel/$id"
                      >
                        <Edit className="h-4 w-4" />
                      </Link>
                      <button
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                        onClick={() => handleDeletePlan(plan.id)}
                        title={t("travel.actions.delete", "Delete plan")}
                        type="button"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mb-2 line-clamp-2 font-semibold text-gray-900">
                    {plan.title}
                  </h3>

                  {plan.destinations && plan.destinations.length > 0 && (
                    <div className="mb-2 flex items-center gap-2 text-gray-600 text-sm">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <span className="line-clamp-1">
                        {plan.destinations?.join(" • ")}
                      </span>
                    </div>
                  )}

                  <div className="mb-2 flex items-center gap-2 text-gray-600 text-sm">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span>
                      {formatDate(plan.start_date ?? "")} -{" "}
                      {formatDate(plan.end_date ?? "")}
                    </span>
                  </div>

                  {plan.participant_ids && plan.participant_ids.length > 0 && (
                    <div className="mb-2 flex items-center gap-2 text-gray-600 text-sm">
                      <Users className="h-4 w-4 text-gray-400" />
                      <span>
                        {plan.participant_ids.length}{" "}
                        {t("travel.participants", "participants")}
                      </span>
                    </div>
                  )}

                  <div className="mt-4">
                    <button
                      className="w-full rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 font-medium text-primary-700 text-sm hover:bg-primary-100"
                      onClick={() =>
                        navigate({
                          to: "/travel/$planId",
                          params: { planId: plan.id },
                        })
                      }
                      type="button"
                    >
                      {t("travel.actions.view", "View Details")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
      </PageLayout>
    </MyTravelPlansPageSEO>
  );
};

export default MyTravelPlansPage;
