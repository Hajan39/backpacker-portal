import { useUser } from "@contexts/user/user-context";
import { Button } from "@ui/button";
import { MapPin, Pencil } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { formatDate } from "@/utils/format-date";
import { shownLinks } from "@/utils/social-link";
import { MemberLinks } from "./member-links";

type ProfileDisplayProps = {
  onEdit?: () => void;
  showEditButton?: boolean;
};

const ProfileDisplay: React.FC<ProfileDisplayProps> = ({
  onEdit,
  showEditButton = true,
}) => {
  const { t } = useTranslation();
  const { profile, loading, refreshProfile } = useUser();

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!profile) {
    return <LoadFailed onRetry={() => void refreshProfile()} />;
  }

  const getExperienceColor = (experience: string) => {
    switch (experience) {
      case "beginner":
        return "bg-success-soft text-success";
      case "intermediate":
        return "bg-accent-soft text-accent";
      case "expert":
        return "bg-info-soft text-info";
      default:
        return "bg-muted text-foreground";
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Header Card */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        {/* Banner */}
        <div className="h-20 bg-primary-soft" />
        {/* Avatar + info row */}
        <div className="-mt-12 flex items-end justify-between px-6 pb-5">
          <div className="flex items-end gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-card bg-primary shadow-xs">
              <span className="font-bold text-2xl text-white">
                {profile.display_name?.charAt(0)?.toUpperCase() ||
                  profile.first_name?.charAt(0)?.toUpperCase() ||
                  profile.email.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="mb-1">
              <h1 className="font-semibold text-2xl text-foreground">
                {profile.display_name ||
                  `${profile.first_name} ${profile.last_name}`.trim() ||
                  profile.email}
              </h1>
              {profile.location && (
                <p className="mt-0.5 flex items-center gap-1 text-muted-foreground text-sm">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.location}
                </p>
              )}
            </div>
          </div>
          {showEditButton && onEdit && (
            <Button
              className="mb-1"
              onClick={onEdit}
              size="sm"
              variant="outline"
            >
              <Pencil className="mr-1.5 h-3.5 w-3.5" />
              {t("profile.editProfile")}
            </Button>
          )}
        </div>
      </div>

      {/* Basic Info */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="mb-4 font-semibold text-foreground text-lg">
          {t("profile.basicInfo")}
        </h2>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {profile.first_name && (
            <div>
              <dt className="font-medium text-muted-foreground text-sm">
                {t("profile.firstName")}
              </dt>
              <dd className="mt-1 text-foreground text-sm">
                {profile.first_name}
              </dd>
            </div>
          )}

          {profile.last_name && (
            <div>
              <dt className="font-medium text-muted-foreground text-sm">
                {t("profile.lastName")}
              </dt>
              <dd className="mt-1 text-foreground text-sm">
                {profile.last_name}
              </dd>
            </div>
          )}

          {profile.nationality && (
            <div>
              <dt className="font-medium text-muted-foreground text-sm">
                {t("profile.nationality")}
              </dt>
              <dd className="mt-1 text-foreground text-sm">
                {profile.nationality}
              </dd>
            </div>
          )}

          {profile.date_of_birth && (
            <div>
              <dt className="font-medium text-muted-foreground text-sm">
                {t("profile.dateOfBirth")}
              </dt>
              <dd className="mt-1 text-foreground text-sm">
                {formatDate(profile.date_of_birth)}
              </dd>
            </div>
          )}

          {profile.travel_experience && (
            <div>
              <dt className="font-medium text-muted-foreground text-sm">
                {t("profile.travelExperience")}
              </dt>
              <dd className="mt-1">
                <span
                  className={`inline-flex rounded-full px-2 py-1 font-semibold text-xs ${getExperienceColor(profile.travel_experience)}`}
                >
                  {t(
                    `profile.experience${profile.travel_experience.charAt(0).toUpperCase() + profile.travel_experience.slice(1)}`
                  )}
                </span>
              </dd>
            </div>
          )}
        </dl>

        {profile.bio && (
          <div className="col-span-full mt-2">
            <p className="mb-1 font-medium text-muted-foreground text-xs uppercase tracking-wide">
              {t("profile.bio")}
            </p>
            <p className="whitespace-pre-wrap text-foreground text-sm leading-relaxed">
              {profile.bio}
            </p>
          </div>
        )}
      </div>

      {/* Languages */}
      {profile.profile_data?.languages &&
        profile.profile_data?.languages.length > 0 && (
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="mb-4 font-semibold text-foreground text-lg">
              {t("profile.languages")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {profile.profile_data?.languages.map((language: string) => (
                <span
                  className="inline-flex rounded-full bg-info-soft px-3 py-1 font-medium text-info text-sm"
                  key={language}
                >
                  {language}
                </span>
              ))}
            </div>
          </div>
        )}

      {/* Interests */}
      {profile.profile_data?.interests &&
        profile.profile_data?.interests.length > 0 && (
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="mb-4 font-semibold text-foreground text-lg">
              {t("profile.interests")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {profile.profile_data?.interests.map((interest: string) => (
                <span
                  className="inline-flex rounded-full bg-accent-soft px-3 py-1 font-medium text-accent text-sm"
                  key={interest}
                >
                  {interest}
                </span>
              ))}
            </div>
          </div>
        )}

      {/* Social Media */}
      {shownLinks(profile.profile_data?.social_media).length > 0 && (
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="mb-2 font-semibold text-foreground text-lg">
            {t("profile.socialMedia")}
          </h2>
          <MemberLinks
            className="-ml-3 flex flex-wrap"
            links={profile.profile_data?.social_media}
          />
        </div>
      )}

      {/* Profile Stats */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="mb-4 font-semibold text-foreground text-lg">
          {t("profile.profileInfo")}
        </h2>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="font-medium text-muted-foreground text-sm">
              {t("profile.profileVisibility")}
            </dt>
            <dd className="mt-1">
              <span
                className={`inline-flex rounded-full px-2 py-1 font-semibold text-xs ${
                  profile.is_visible_in_community
                    ? "bg-success-soft text-success"
                    : "bg-muted text-foreground"
                }`}
              >
                {profile.is_visible_in_community
                  ? t("profile.public")
                  : t("profile.private")}
              </span>
            </dd>
          </div>

          <div>
            <dt className="font-medium text-muted-foreground text-sm">
              {t("profile.memberSince")}
            </dt>
            <dd className="mt-1 font-medium text-primary text-sm">
              {formatDate(profile.created_at)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default ProfileDisplay;
