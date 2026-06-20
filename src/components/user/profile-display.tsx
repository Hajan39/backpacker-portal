import { useUser } from "@contexts/user/user-context";
import { Button } from "@ui/button";
import dayjs from "dayjs";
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
import { formatDate } from "@/utils/formatting";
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
        <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-primary-100">
          <User className="h-12 w-12 text-gray-400" />
        </div>
        <h3 className="mb-2 font-medium text-lg text-primary-800">
          {t("profile.noProfile")}
        </h3>
        <p className="mb-4 text-primary-700">
          {t("profile.createProfilePrompt")}
        </p>
        {showEditButton && onEdit && (
          <Button onClick={onEdit}>{t("profile.createProfile")}</Button>
        )}
      </div>
    );
  }

  const getExperienceColor = (experience: string) => {
    switch (experience) {
      case "beginner":
        return "bg-green-100 text-green-800";
      case "intermediate":
        return "bg-yellow-100 text-yellow-800";
      case "expert":
        return "bg-info-100 text-info-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Header Card */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {/* Banner */}
        <div className="h-24 bg-gradient-to-r from-primary-600 via-primary-500 to-amber-500" />
        {/* Avatar + info row */}
        <div className="-mt-12 flex items-end justify-between px-6 pb-5">
          <div className="flex items-end gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-primary-600 shadow-md">
              <span className="font-bold text-2xl text-white">
                {profile.display_name?.charAt(0)?.toUpperCase() ||
                  profile.first_name?.charAt(0)?.toUpperCase() ||
                  profile.email.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="mb-1">
              <h1 className="font-bold text-2xl text-gray-900">
                {profile.display_name ||
                  `${profile.first_name} ${profile.last_name}`.trim() ||
                  profile.email}
              </h1>
              {profile.location && (
                <p className="mt-0.5 flex items-center gap-1 text-gray-600 text-sm">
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
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 font-semibold text-gray-900 text-lg">
          {t("profile.basicInfo")}
        </h2>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {profile.first_name && (
            <div>
              <dt className="font-medium text-gray-500 text-sm">
                {t("profile.firstName")}
              </dt>
              <dd className="mt-1 text-gray-900 text-sm">
                {profile.first_name}
              </dd>
            </div>
          )}

          {profile.last_name && (
            <div>
              <dt className="font-medium text-gray-500 text-sm">
                {t("profile.lastName")}
              </dt>
              <dd className="mt-1 text-gray-900 text-sm">
                {profile.last_name}
              </dd>
            </div>
          )}

          {profile.nationality && (
            <div>
              <dt className="font-medium text-gray-500 text-sm">
                {t("profile.nationality")}
              </dt>
              <dd className="mt-1 text-gray-900 text-sm">
                {profile.nationality}
              </dd>
            </div>
          )}

          {profile.date_of_birth && (
            <div>
              <dt className="font-medium text-gray-500 text-sm">
                {t("profile.dateOfBirth")}
              </dt>
              <dd className="mt-1 text-gray-900 text-sm">
                {formatDate(new Date(profile.date_of_birth))}
              </dd>
            </div>
          )}

          {profile.travel_experience && (
            <div>
              <dt className="font-medium text-gray-500 text-sm">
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
            <p className="mb-1 font-medium text-gray-500 text-xs uppercase tracking-wide">
              {t("profile.bio")}
            </p>
            <p className="whitespace-pre-wrap text-gray-700 text-sm leading-relaxed">
              {profile.bio}
            </p>
          </div>
        )}
      </div>

      {/* Languages */}
      {profile.profile_data?.languages &&
        profile.profile_data?.languages.length > 0 && (
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-4 font-semibold text-gray-900 text-lg">
              {t("profile.languages")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {profile.profile_data?.languages.map((language: string) => (
                <span
                  className="inline-flex rounded-full bg-info-100 px-3 py-1 font-medium text-info-800 text-sm"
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
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-4 font-semibold text-gray-900 text-lg">
              {t("profile.interests")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {profile.profile_data?.interests.map((interest: string) => (
                <span
                  className="inline-flex rounded-full bg-purple-100 px-3 py-1 font-medium text-purple-800 text-sm"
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
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="mb-4 font-semibold text-gray-900 text-lg">
            {t("profile.socialMedia")}
          </h2>
          <div className="space-y-3">
            {profile.profile_data?.social_media?.instagram && (
              <a
                className="flex items-center text-pink-600 hover:text-pink-700"
                href={`https://instagram.com/${profile.profile_data?.social_media?.instagram.replace("@", "")}`}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Instagram className="mr-2 h-5 w-5" />@
                {profile.profile_data?.social_media?.instagram.replace("@", "")}
              </a>
            )}

            {profile.profile_data?.social_media?.facebook && (
              <a
                className="flex items-center text-primary-600 hover:text-primary-700"
                href={
                  profile.profile_data?.social_media?.facebook.startsWith(
                    "http"
                  )
                    ? profile.profile_data?.social_media?.facebook
                    : `https://facebook.com/${profile.profile_data?.social_media?.facebook}`
                }
                rel="noopener noreferrer"
                target="_blank"
              >
                <Facebook className="mr-2 h-5 w-5" />
                Facebook
              </a>
            )}

            {profile.profile_data?.social_media?.linkedin && (
              <a
                className="flex items-center text-primary-700 hover:text-primary-800"
                href={
                  profile.profile_data?.social_media?.linkedin.startsWith(
                    "http"
                  )
                    ? profile.profile_data?.social_media?.linkedin
                    : `https://linkedin.com/in/${profile.profile_data?.social_media?.linkedin}`
                }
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
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 font-semibold text-gray-900 text-lg">
          {t("profile.profileInfo")}
        </h2>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="font-medium text-gray-500 text-sm">
              {t("profile.profileVisibility")}
            </dt>
            <dd className="mt-1">
              <span
                className={`inline-flex rounded-full px-2 py-1 font-semibold text-xs ${
                  profile.is_visible_in_community
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {profile.is_visible_in_community
                  ? t("profile.public")
                  : t("profile.private")}
              </span>
            </dd>
          </div>

          <div>
            <dt className="font-medium text-gray-500 text-sm">
              {t("profile.memberSince")}
            </dt>
            <dd className="mt-1 font-medium text-primary-600 text-sm">
              {dayjs(profile.created_at).format("DD.MM.YYYY")}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default ProfileDisplay;
