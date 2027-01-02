import { useAuth } from "@contexts/auth/auth-context";
import { useUser } from "@contexts/user/user-context";
import { Button } from "@ui/button";
import { Card } from "@ui/card";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Fold } from "@/components/forms/fold";
import { useAppForm } from "@/components/forms/form-context";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "@/components/user/member-avatar";
import {
  forgetPhotos,
  PHOTO_TYPES,
  uploadPhoto,
} from "@/services/photos-service";
import type { UserProfile } from "@/types/user";
import { sanitizeTags, sanitizeText } from "@/utils/sanitization";
import { cleanLinks, type LinkService } from "@/utils/social-link";
import { showToast } from "@/utils/toast";
import { LocationSelect } from "./location-select";
import { MemberLinksFields } from "./member-links-fields";
import { TagsField, withTag } from "./tags-field";

/** The database keeps no more. */
const BIO_MAX_LENGTH = 500;

type ProfileFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

/**
 * Waits for the profile, which every member gets when signing in. A form shown
 * earlier would start empty and lose a photo uploaded in the meantime.
 */
const ProfileForm: React.FC<ProfileFormProps> = (props) => {
  const { profile, failed, refreshProfile } = useUser();
  if (profile) {
    return <LoadedProfileForm {...props} profile={profile} />;
  }
  return failed ? (
    <LoadFailed onRetry={() => void refreshProfile()} />
  ) : (
    <LoadingSpinner className="mx-auto my-16" />
  );
};

const LoadedProfileForm: React.FC<
  ProfileFormProps & { profile: UserProfile }
> = ({ onSuccess, onCancel, profile }) => {
  const { t } = useTranslation();
  const { updateProfile, loading, refreshProfile } = useUser();
  const { currentUser } = useAuth();
  const [error, setError] = useState<string>("");
  const [wrongLinks, setWrongLinks] = useState<LinkService[]>([]);
  const photoInput = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [profileImageUrl, setProfileImageUrl] = useState(
    profile?.profile_picture || ""
  );

  // Update profile image URL when profile changes
  useEffect(() => {
    if (profile?.profile_picture) {
      setProfileImageUrl(profile.profile_picture);
    }
  }, [profile?.profile_picture]);

  const form = useAppForm({
    defaultValues: {
      displayName: profile?.display_name || "",
      first_name: profile?.first_name || "",
      last_name: profile?.last_name || "",
      bio: profile?.bio || "",
      location: profile?.location || "",
      nationality: profile?.nationality || "",
      dateOfBirth: profile?.date_of_birth || "",
      languages: profile?.profile_data?.languages || [],
      interests: profile?.profile_data?.interests || [],
      typedLanguage: "",
      typedInterest: "",
      travelExperience: profile?.travel_experience || "beginner",
      isPublic: profile?.is_visible_in_community ?? false,
      socialMedia: profile?.profile_data?.social_media || {},
      linksUnderStories: profile?.profile_data?.links_under_stories ?? false,
    },
    onSubmit: async ({ value }) => {
      setError("");
      const checked = cleanLinks(value.socialMedia);
      setWrongLinks(checked.wrong);
      if (checked.wrong.length > 0) {
        setError(t("memberLinks.wrong"));
        return;
      }

      const languages = withTag(value.languages, value.typedLanguage);
      const interests = withTag(value.interests, value.typedInterest);
      form.setFieldValue("languages", languages);
      form.setFieldValue("interests", interests);
      form.setFieldValue("typedLanguage", "");
      form.setFieldValue("typedInterest", "");

      try {
        const profileData = {
          display_name: sanitizeText(value.displayName, { maxLength: 100 }),
          first_name: sanitizeText(value.first_name, { maxLength: 50 }),
          last_name: sanitizeText(value.last_name, { maxLength: 50 }),
          bio: sanitizeText(value.bio, { maxLength: BIO_MAX_LENGTH }),
          location: sanitizeText(value.location, { maxLength: 100 }),
          nationality: sanitizeText(value.nationality, { maxLength: 50 }),
          date_of_birth: value.dateOfBirth || null,
          travel_experience: value.travelExperience,
          // Somebody who was not asked yet has not said no.
          ...((profile.is_visible_in_community !== null ||
            form.getFieldMeta("isPublic")?.isDirty) && {
            is_visible_in_community: value.isPublic,
          }),
          profile_picture: profileImageUrl || null,
          profile_data: {
            languages: sanitizeTags(languages),
            interests: sanitizeTags(interests),
            social_media: checked.links,
            links_under_stories: value.linksUnderStories,
          },
        };

        await updateProfile(profileData);
        showToast({
          title: t("common.success", "Success"),
          message: t("profile.updateSuccess", "Profile updated successfully"),
          type: "success",
        });

        onSuccess?.();
      } catch (err) {
        console.error(err);
        const errorMessage = t("profile.saveFailed", "Failed to save profile");
        setError(errorMessage);
        showToast({
          title: errorMessage,
          message: t("common.tryAgain"),
          type: "error",
        });
      }
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!(file && currentUser)) {
      return;
    }

    // Validace typu souboru
    if (!file.type.startsWith("image/")) {
      showToast({
        title: t("profile.invalidImageType", "Please upload an image file"),
        type: "error",
      });
      return;
    }

    setUploadingImage(true);
    try {
      const publicUrl = await uploadPhoto(file, currentUser.id);

      // The photo is saved at once, without waiting for the rest of the form.
      await updateProfile({ profile_picture: publicUrl });
      await forgetPhotos([profile.profile_picture ?? ""]);
      await refreshProfile();
      setProfileImageUrl(publicUrl);
      showToast({
        title: t("common.success", "Success"),
        message: t("profile.imageUploadSuccess", "Image uploaded successfully"),
        type: "success",
      });
    } catch (error) {
      console.error("Failed to upload image:", error);
      showToast({
        title: t("profile.imageUploadFailed", "Failed to upload image"),
        message: t("common.tryAgain"),
        type: "error",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const linkCount = Object.values(
    profile.profile_data?.social_media ?? {}
  ).filter(Boolean).length;

  return (
    <form
      className="mx-auto max-w-2xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <Card className="gap-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <MemberAvatar
            className="size-20 text-2xl"
            name={profile.display_name || profile.first_name}
            photo={profileImageUrl}
          />
          <Button
            loading={uploadingImage}
            onClick={() => photoInput.current?.click()}
            type="button"
            variant="outline"
          >
            {t("profile.uploadProfilePicture")}
          </Button>
          <Input
            accept={PHOTO_TYPES}
            aria-hidden="true"
            className="hidden"
            disabled={uploadingImage}
            id="profile-image"
            onChange={handleImageUpload}
            ref={photoInput}
            tabIndex={-1}
            type="file"
          />
        </div>
        <form.AppField name="displayName">
          {(field) => (
            <field.TextField
              help="profile.displayName"
              label={t("profile.displayName")}
              name="displayName"
              placeholder={t("profile.displayNamePlaceholder")}
            />
          )}
        </form.AppField>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <form.AppField name="first_name">
            {(field) => (
              <field.TextField
                autoComplete="given-name"
                help="profile.firstName"
                label={t("profile.firstName")}
                name="first_name"
              />
            )}
          </form.AppField>
          <form.AppField name="last_name">
            {(field) => (
              <field.TextField
                autoComplete="family-name"
                help="profile.lastName"
                label={t("profile.lastName")}
                name="last_name"
              />
            )}
          </form.AppField>
        </div>
        <form.AppField name="bio">
          {(field) => (
            <field.Textarea
              help="profile.bio"
              helperText={t("jobs.create.fields.descriptionCounter", {
                used: field.state.value.length,
                max: BIO_MAX_LENGTH,
              })}
              label={t("profile.bio")}
              maxLength={BIO_MAX_LENGTH}
              name="bio"
              rows={4}
            />
          )}
        </form.AppField>
        <form.AppField name="isPublic">
          {(field) => (
            <field.Checkbox
              help="profile.makeProfilePublic"
              label={t("profile.makeProfilePublic")}
              name="isPublic"
            />
          )}
        </form.AppField>
      </Card>

      <Card className="gap-4 p-4 sm:p-6">
        <h2 className="font-semibold text-foreground text-lg">
          {t("profile.locationInfo", "Location & Travel")}
        </h2>
        <form.AppField name="location">
          {(field) => (
            <LocationSelect
              error={field.state.meta.errors?.[0]}
              help="profile.location"
              label={t("profile.location")}
              onChange={(value) =>
                field.handleChange(
                  typeof value === "string" ? value : value.cityName
                )
              }
              placeholder={t(
                "profile.locationPlaceholder",
                "Select location..."
              )}
              value={field.state.value || ""}
            />
          )}
        </form.AppField>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField name="nationality">
            {(field) => (
              <field.TextField
                help="profile.nationality"
                label={t("profile.nationality")}
                name="nationality"
              />
            )}
          </form.AppField>
          <form.AppField name="dateOfBirth">
            {(field) => (
              <field.TextField
                autoComplete="bday"
                help="profile.dateOfBirth"
                label={t("profile.dateOfBirth")}
                name="dateOfBirth"
                type="date"
              />
            )}
          </form.AppField>
        </div>
        <form.AppField name="travelExperience">
          {(field) => (
            <field.Choice
              help="profile.travelExperience"
              label={t("profile.travelExperience")}
              name="travelExperience"
              options={[
                { value: "beginner", label: t("profile.experienceBeginner") },
                {
                  value: "intermediate",
                  label: t("profile.experienceIntermediate"),
                },
                { value: "expert", label: t("profile.experienceExpert") },
              ]}
            />
          )}
        </form.AppField>
        <form.Field name="languages">
          {(field) => (
            <form.Field name="typedLanguage">
              {(typed) => (
                <TagsField
                  help="profile.languages"
                  label={t("profile.languages")}
                  onChange={field.handleChange}
                  onTyped={typed.handleChange}
                  placeholder={t("profile.languagePlaceholder")}
                  typed={typed.state.value}
                  value={field.state.value}
                />
              )}
            </form.Field>
          )}
        </form.Field>
        <form.Field name="interests">
          {(field) => (
            <form.Field name="typedInterest">
              {(typed) => (
                <TagsField
                  help="profile.interests"
                  label={t("profile.interests")}
                  onChange={field.handleChange}
                  onTyped={typed.handleChange}
                  placeholder={t("profile.interestPlaceholder")}
                  typed={typed.state.value}
                  value={field.state.value}
                />
              )}
            </form.Field>
          )}
        </form.Field>
        <Fold
          open={wrongLinks.length > 0}
          title={
            linkCount > 0
              ? `${t("profile.socialMedia")} (${linkCount})`
              : t("profile.socialMedia")
          }
        >
          <form.Field name="socialMedia">
            {(field) => (
              <MemberLinksFields
                onChange={field.handleChange}
                value={field.state.value}
                wrong={wrongLinks}
              />
            )}
          </form.Field>
          <form.AppField name="linksUnderStories">
            {(field) => (
              <field.Checkbox
                help="profile.showLinks"
                label={t("memberLinks.show")}
                name="linksUnderStories"
              />
            )}
          </form.AppField>
          <p className="text-muted-foreground text-sm">
            {t("memberLinks.hint")}
          </p>
        </Fold>
      </Card>

      {error && <ErrorMessage message={error} />}
      <div className="sticky bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))] z-10 -mx-4 flex justify-end gap-3 border-t bg-card px-4 py-2 sm:mx-0 md:static md:border-0 md:bg-transparent md:p-0">
        {onCancel && (
          <Button onClick={onCancel} type="button" variant="outline">
            {t("common.cancel")}
          </Button>
        )}
        <Button
          disabled={loading || uploadingImage}
          loading={loading}
          type="submit"
        >
          {t("profile.updateProfile")}
        </Button>
      </div>
    </form>
  );
};

export default ProfileForm;
