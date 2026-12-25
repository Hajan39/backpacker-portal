import { useUser } from "@contexts/user/user-context";
import { Button } from "@ui/button";
import {
  Facebook,
  Instagram,
  Linkedin,
  MapPin,
  Pencil,
  User,
} from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/utils/format-date";
import { socialLink } from "@/utils/social-link";
import { LoadingSpinner } from "../common/loading-spinner";

type ProfileDisplayProps = {
  onEdit?: () => void;
  showEditButton?: boolean;
};

const ProfileDisplay: React.FC<ProfileDisplayProps> = ({
  onEdit,
  showEditButton = true,
}) => {
  const { t } = useTranslation();
  const { profile, loading } = useUser();

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="py-12 text-center">
        <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-primary-soft">
          <User className="h-12 w-12 text-muted-foreground" />
        </div>
        <h3 className="mb-2 font-medium text-lg text-primary">
          {t("profile.noProfile")}
        </h3>
        <p className="mb-4 text-primary">{t("profile.createProfilePrompt")}</p>
        {showEditButton && onEdit && (
          <Button onClick={onEdit}>{t("profile.createProfile")}</Button>
        )}
      </div>
    );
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
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {/* Banner */}
        <div className="h-24 bg-gradient-to-r from-primary via-primary to-accent-hover" />
        {/* Avatar + info row */}
        <div className="-mt-12 flex items-end justify-between px-6 pb-5">
          <div className="flex items-end gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-primary shadow-md">
              <span className="font-bold text-2xl text-white">
                {profile.display_name?.charAt(0)?.toUpperCase() ||
                  profile.first_name?.charAt(0)?.toUpperCase() ||
                  profile.email.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="mb-1">
              <h1 className="font-bold text-2xl text-foreground">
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
      {(profile.profile_data?.social_media?.instagram ||
        profile.profile_data?.social_media?.facebook ||
        profile.profile_data?.social_media?.linkedin) && (
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="mb-4 font-semibold text-foreground text-lg">
            {t("profile.socialMedia")}
          </h2>
          <div className="space-y-3">
            {profile.profile_data?.social_media?.instagram && (
              <a
                className="flex items-center text-accent hover:text-accent"
                href={socialLink(
                  "instagram",
                  profile.profile_data.social_media.instagram
                )}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Instagram className="mr-2 h-5 w-5" />@
                {profile.profile_data?.social_media?.instagram.replace("@", "")}
              </a>
            )}

            {profile.profile_data?.social_media?.facebook && (
              <a
                className="flex items-center text-primary hover:text-primary"
                href={socialLink(
                  "facebook",
                  profile.profile_data.social_media.facebook
                )}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Facebook className="mr-2 h-5 w-5" />
                Facebook
              </a>
            )}

            {profile.profile_data?.social_media?.linkedin && (
              <a
                className="flex items-center text-primary hover:text-primary"
                href={socialLink(
                  "linkedin",
                  profile.profile_data.social_media.linkedin
                )}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Linkedin className="mr-2 h-5 w-5" />
                LinkedIn
              </a>
            )}
          </div>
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
