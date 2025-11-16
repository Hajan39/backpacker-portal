import { useUser } from "@contexts/user/user-context";
import { Button } from "@ui/button";
import dayjs from "dayjs";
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
          <svg
            className="h-12 w-12 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <title>No profile</title>
            <path
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
          </svg>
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
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-600">
            <span className="font-bold text-2xl text-white">
              {profile.display_name?.charAt(0)?.toUpperCase() ||
                profile.first_name?.charAt(0)?.toUpperCase() ||
                profile.email.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <h1 className="font-bold text-2xl text-primary-800">
              {profile.display_name ||
                `${profile.first_name} ${profile.last_name}`.trim() ||
                profile.email}
            </h1>
            {profile.location && (
              <p className="mt-1 flex items-center text-primary-700">
                <svg
                  className="mr-1 h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Location</title>
                  <path
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                  <path
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                </svg>
                {profile.location}
              </p>
            )}
          </div>
        </div>
        {showEditButton && onEdit && (
          <Button onClick={onEdit} variant="ghost">
            <svg
              className="mr-2 h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <title>Edit profile</title>
              <path
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
              />
            </svg>
            {t("profile.editProfile")}
          </Button>
        )}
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
                {t("profile.first_name")}
              </dt>
              <dd className="mt-1 text-gray-900 text-sm">
                {profile.first_name}
              </dd>
            </div>
          )}

          {profile.last_name && (
            <div>
              <dt className="font-medium text-gray-500 text-sm">
                {t("profile.last_name")}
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
          <div className="mt-6">
            <dt className="font-medium text-gray-500 text-sm">
              {t("profile.bio")}
            </dt>
            <dd className="mt-1 whitespace-pre-wrap text-gray-900 text-sm">
              {profile.bio}
            </dd>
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
                <svg
                  className="mr-2 h-5 w-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Instagram</title>
                  <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 6.621 5.367 11.988 11.988 11.988s11.987-5.367 11.987-11.988C24.004 5.367 18.637.001 12.017.001zM8.449 16.988c-1.297 0-2.448-.49-3.327-1.297L3.325 16.988h2.123c1.298 0 2.449.49 3.327 1.297z" />
                </svg>
                @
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
                <svg
                  className="mr-2 h-5 w-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Facebook</title>
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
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
                <svg
                  className="mr-2 h-5 w-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>LinkedIn</title>
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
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
            <dd className="mt-1 text-gray-900 text-sm">
              {dayjs(profile.created_at).format("DD.MM.YYYY")}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default ProfileDisplay;
