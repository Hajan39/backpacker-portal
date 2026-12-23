import { useAuth } from "@contexts/auth/auth-context";
import { useUser } from "@contexts/user/user-context";
import { Button } from "@ui/button";
import { Card } from "@ui/card";
import {
  Eye,
  EyeOff,
  Globe,
  Heart,
  MapPin,
  Share2,
  Upload,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { sanitizeTags, sanitizeText } from "@/utils/sanitization";
import { storagePath } from "@/utils/storage-path";
import { showToast } from "@/utils/toast";
import { useAppForm } from "../form-context";
import { LocationSelect } from "./location-select";

type ProfileFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

const ProfileForm: React.FC<ProfileFormProps> = ({ onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { profile, updateProfile, createProfile, loading, refreshProfile } =
    useUser();
  const { currentUser } = useAuth();
  const [error, setError] = useState<string>("");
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
      travelExperience: profile?.travel_experience || "beginner",
      isPublic: profile?.is_visible_in_community ?? true,
      socialMedia: profile?.profile_data?.social_media || {},
    },
    onSubmit: async ({ value }) => {
      setError("");

      try {
        const profileData = {
          display_name: sanitizeText(value.displayName, { maxLength: 100 }),
          first_name: sanitizeText(value.first_name, { maxLength: 50 }),
          last_name: sanitizeText(value.last_name, { maxLength: 50 }),
          bio: sanitizeText(value.bio, { maxLength: 500 }),
          location: sanitizeText(value.location, { maxLength: 100 }),
          nationality: sanitizeText(value.nationality, { maxLength: 50 }),
          date_of_birth: value.dateOfBirth || null,
          travel_experience: value.travelExperience,
          is_visible_in_community: value.isPublic,
          profile_picture: profileImageUrl || null,
          profile_data: {
            languages: sanitizeTags(
              value.languages.filter((lang) => lang.trim() !== "")
            ),
            interests: sanitizeTags(
              value.interests.filter((interest) => interest.trim() !== "")
            ),
            social_media: {
              instagram: sanitizeText(value.socialMedia.instagram || "", {
                maxLength: 100,
                allowUrls: true,
              }),
              facebook: sanitizeText(value.socialMedia.facebook || "", {
                maxLength: 100,
                allowUrls: true,
              }),
              linkedin: sanitizeText(value.socialMedia.linkedin || "", {
                maxLength: 100,
                allowUrls: true,
              }),
            },
          },
        };

        if (profile) {
          await updateProfile(profileData);
          showToast({
            title: t("common.success", "Úspěch"),
            message: t(
              "profile.updateSuccess",
              "Profil byl úspěšně aktualizován"
            ),
            type: "success",
          });
        } else {
          await createProfile({
            ...profileData,
            email: currentUser?.email || "",
            name: value.displayName || currentUser?.email || "",
            role: "USER",
          });
          showToast({
            title: t("common.success", "Úspěch"),
            message: t("profile.createSuccess", "Profil byl úspěšně vytvořen"),
            type: "success",
          });
        }

        onSuccess?.();
      } catch (err: unknown) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : t("profile.saveFailed", "Nepodařilo se uložit profil");
        setError(errorMessage);
        showToast({
          title: t("common.error", "Chyba"),
          message: errorMessage,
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
        title: t("common.error", "Chyba"),
        message: t("profile.invalidImageType", "Prosím nahrajte obrázek"),
        type: "error",
      });
      return;
    }

    // Validace velikosti (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      showToast({
        title: t("common.error", "Chyba"),
        message: t(
          "profile.imageTooLarge",
          "Obrázek je příliš velký (max 5MB)"
        ),
        type: "error",
      });
      return;
    }

    setUploadingImage(true);
    try {
      // Upload do Supabase Storage
      const fileName = storagePath(currentUser.id, file.name);

      const { supabase } = await import("@/settings/supabase");
      const { error: uploadError } = await supabase.storage
        .from("profiles")
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Získání public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("profiles").getPublicUrl(fileName);

      // Okamžitě aktualizovat profil v databázi
      if (profile) {
        await updateProfile({ profile_picture: publicUrl });

        // Refresh profilu pro zobrazení změn
        await refreshProfile();

        setProfileImageUrl(publicUrl);
        showToast({
          title: t("common.success", "Úspěch"),
          message: t(
            "profile.imageUploadSuccess",
            "Obrázek byl úspěšně nahrán"
          ),
          type: "success",
        });
      } else {
        // Pokud profil ještě neexistuje, jen nastavit URL pro pozdější uložení
        setProfileImageUrl(publicUrl);
        showToast({
          title: t("common.success", "Úspěch"),
          message: t(
            "profile.imageUploadSuccess",
            "Obrázek byl úspěšně nahrán"
          ),
          type: "success",
        });
      }
    } catch (error) {
      console.error("Failed to upload image:", error);
      showToast({
        title: t("common.error", "Chyba"),
        message: t("profile.imageUploadFailed", "Nepodařilo se nahrát obrázek"),
        type: "error",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const addLanguage = () => {
    const currentLanguages = form.getFieldValue("languages");
    form.setFieldValue("languages", [...currentLanguages, ""]);
  };

  const removeLanguage = (index: number) => {
    const currentLanguages = form.getFieldValue("languages");
    form.setFieldValue(
      "languages",
      currentLanguages.filter((_, i) => i !== index)
    );
  };

  const addInterest = () => {
    const currentInterests = form.getFieldValue("interests");
    form.setFieldValue("interests", [...currentInterests, ""]);
  };

  const removeInterest = (index: number) => {
    const currentInterests = form.getFieldValue("interests");
    form.setFieldValue(
      "interests",
      currentInterests.filter((_, i) => i !== index)
    );
  };

  const getInitials = () => {
    const firstName = form.getFieldValue("first_name");
    const lastName = form.getFieldValue("last_name");
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase() || "?";
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="text-center md:text-left">
        <h1 className="font-bold text-3xl text-gray-900 md:text-4xl">
          {profile ? t("profile.editProfile") : t("profile.createProfile")}
        </h1>
        <p className="mt-2 text-gray-600">{t("profile.profileDescription")}</p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
      >
        {/* Profile Picture Section */}
        <Card className="p-6">
          <div className="flex flex-col items-center space-y-4 md:flex-row md:space-x-6 md:space-y-0">
            <div className="relative">
              <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-gray-200 bg-gradient-to-br from-primary-400 to-primary-600 shadow-lg">
                {profileImageUrl ? (
                  // biome-ignore lint/correctness/useImageSize: dynamic user profile photo
                  <img
                    alt="Profile"
                    className="h-full w-full object-cover"
                    src={profileImageUrl}
                  />
                ) : (
                  <span className="font-bold text-4xl text-white">
                    {getInitials()}
                  </span>
                )}
              </div>
              <label
                className="absolute right-0 bottom-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-primary-600 shadow-lg transition-all hover:bg-primary-700"
                htmlFor="profile-image"
              >
                <Upload className="h-5 w-5 text-white" />
                <input
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  disabled={uploadingImage}
                  id="profile-image"
                  onChange={handleImageUpload}
                  type="file"
                />
              </label>
            </div>
            <div className="flex-1 text-center md:text-left">
              <h3 className="font-semibold text-gray-900 text-xl">
                {form.getFieldValue("displayName") || t("profile.displayName")}
              </h3>
              <p className="mt-1 text-gray-600 text-sm">
                {uploadingImage
                  ? t("common.loading")
                  : t("profile.uploadProfilePicture")}
              </p>
            </div>
          </div>
        </Card>

        {/* Basic Information */}
        <Card className="p-6">
          <div className="mb-4 flex items-center space-x-2">
            <User className="h-5 w-5 text-primary-600" />
            <h3 className="font-semibold text-gray-900 text-lg">
              {t("profile.basicInfo")}
            </h3>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <form.AppField name="first_name">
                {(field) => (
                  <field.TextField
                    label={t("profile.firstName")}
                    name="first_name"
                    placeholder={t("profile.firstNamePlaceholder")}
                  />
                )}
              </form.AppField>

              <form.AppField name="last_name">
                {(field) => (
                  <field.TextField
                    label={t("profile.lastName")}
                    name="last_name"
                    placeholder={t("profile.lastNamePlaceholder")}
                  />
                )}
              </form.AppField>
            </div>

            <form.AppField name="displayName">
              {(field) => (
                <field.TextField
                  label={t("profile.displayName")}
                  name="displayName"
                  placeholder={t("profile.displayNamePlaceholder")}
                />
              )}
            </form.AppField>

            <form.AppField name="bio">
              {(field) => (
                <field.Textarea
                  label={t("profile.bio")}
                  name="bio"
                  placeholder={t("profile.bioPlaceholder")}
                  rows={4}
                />
              )}
            </form.AppField>
          </div>
        </Card>

        {/* Location & Travel Info */}
        <Card className="p-6">
          <div className="mb-4 flex items-center space-x-2">
            <MapPin className="h-5 w-5 text-primary-600" />
            <h3 className="font-semibold text-gray-900 text-lg">
              {t("profile.locationInfo", "Lokace a cestování")}
            </h3>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <form.AppField name="location">
                {(field) => (
                  <LocationSelect
                    error={field.state.meta.errors?.[0]}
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

              <form.AppField name="nationality">
                {(field) => (
                  <field.TextField
                    label={t("profile.nationality")}
                    name="nationality"
                    placeholder={t("profile.nationalityPlaceholder")}
                  />
                )}
              </form.AppField>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <form.AppField name="dateOfBirth">
                {(field) => (
                  <field.TextField
                    label={t("profile.dateOfBirth")}
                    name="dateOfBirth"
                    type="date"
                  />
                )}
              </form.AppField>

              <form.AppField name="travelExperience">
                {(field) => (
                  <field.Select
                    label={t("profile.travelExperience")}
                    name="travelExperience"
                    options={[
                      {
                        value: "beginner",
                        label: t("profile.experienceBeginner"),
                      },
                      {
                        value: "intermediate",
                        label: t("profile.experienceIntermediate"),
                      },
                      { value: "expert", label: t("profile.experienceExpert") },
                    ]}
                  />
                )}
              </form.AppField>
            </div>
          </div>
        </Card>

        {/* Languages */}
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Globe className="h-5 w-5 text-primary-600" />
              <h3 className="font-semibold text-gray-900 text-lg">
                {t("profile.languages")}
              </h3>
            </div>
            <Button
              onClick={addLanguage}
              size="sm"
              type="button"
              variant="outline"
            >
              {t("profile.addLanguage")}
            </Button>
          </div>

          <form.Field name="languages">
            {(field) => (
              <div className="space-y-2">
                {field.state.value.length === 0 ? (
                  <p className="text-gray-500 text-sm">
                    {t(
                      "profile.noLanguages",
                      "Zatím nebyly přidány žádné jazyky"
                    )}
                  </p>
                ) : (
                  field.state.value.map((language: string, index: number) => (
                    <div
                      className="flex items-center space-x-2"
                      key={language || `lang-empty-${index}`}
                    >
                      <div className="flex-1">
                        <form.AppField name="languages">
                          {(fieldItem) => (
                            <fieldItem.TextField
                              name="languages"
                              onChange={(
                                e: React.ChangeEvent<HTMLInputElement>
                              ) => {
                                const newLanguages = [...field.state.value];
                                newLanguages[index] = e.target.value;
                                field.handleChange(newLanguages);
                              }}
                              placeholder={t("profile.languagePlaceholder")}
                              value={language}
                            />
                          )}
                        </form.AppField>
                      </div>
                      <Button
                        onClick={() => removeLanguage(index)}
                        size="sm"
                        type="button"
                        variant="destructive"
                      >
                        {t("common.remove")}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </form.Field>
        </Card>

        {/* Interests */}
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Heart className="h-5 w-5 text-primary-600" />
              <h3 className="font-semibold text-gray-900 text-lg">
                {t("profile.interests")}
              </h3>
            </div>
            <Button
              onClick={addInterest}
              size="sm"
              type="button"
              variant="outline"
            >
              {t("profile.addInterest")}
            </Button>
          </div>

          <form.Field name="interests">
            {(field) => (
              <div className="space-y-2">
                {field.state.value.length === 0 ? (
                  <p className="text-gray-500 text-sm">
                    {t(
                      "profile.noInterests",
                      "Zatím nebyly přidány žádné zájmy"
                    )}
                  </p>
                ) : (
                  field.state.value.map((interest: string, index: number) => (
                    <div
                      className="flex items-center space-x-2"
                      key={interest || `interest-empty-${index}`}
                    >
                      <div className="flex-1">
                        <form.AppField name="interests">
                          {(fieldItem) => (
                            <fieldItem.TextField
                              name="interests"
                              onChange={(
                                e: React.ChangeEvent<HTMLInputElement>
                              ) => {
                                const newInterests = [...field.state.value];
                                newInterests[index] = e.target.value;
                                field.handleChange(newInterests);
                              }}
                              placeholder={t("profile.interestPlaceholder")}
                              value={interest}
                            />
                          )}
                        </form.AppField>
                      </div>
                      <Button
                        onClick={() => removeInterest(index)}
                        size="sm"
                        type="button"
                        variant="destructive"
                      >
                        {t("common.remove")}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </form.Field>
        </Card>

        {/* Social Media */}
        <Card className="p-6">
          <div className="mb-4 flex items-center space-x-2">
            <Share2 className="h-5 w-5 text-primary-600" />
            <h3 className="font-semibold text-gray-900 text-lg">
              {t("profile.socialMedia")}
            </h3>
          </div>

          <div className="space-y-4">
            <form.AppField name="socialMedia.instagram">
              {(field) => (
                <field.TextField
                  label="Instagram"
                  name="socialMedia.instagram"
                  placeholder="@username"
                />
              )}
            </form.AppField>

            <form.AppField name="socialMedia.facebook">
              {(field) => (
                <field.TextField
                  label="Facebook"
                  name="socialMedia.facebook"
                  placeholder="facebook.com/username"
                />
              )}
            </form.AppField>

            <form.AppField name="socialMedia.linkedin">
              {(field) => (
                <field.TextField
                  label="LinkedIn"
                  name="socialMedia.linkedin"
                  placeholder="linkedin.com/in/username"
                />
              )}
            </form.AppField>
          </div>
        </Card>

        {/* Privacy */}
        <Card className="p-6">
          <div className="mb-4 flex items-center space-x-2">
            {form.getFieldValue("isPublic") ? (
              <Eye className="h-5 w-5 text-primary-600" />
            ) : (
              <EyeOff className="h-5 w-5 text-gray-600" />
            )}
            <h3 className="font-semibold text-gray-900 text-lg">
              {t("profile.privacy")}
            </h3>
          </div>

          <form.AppField name="isPublic">
            {(field) => (
              <div className="flex items-start space-x-3">
                <field.Checkbox
                  label={t("profile.makeProfilePublic")}
                  name="isPublic"
                />
              </div>
            )}
          </form.AppField>
        </Card>

        {/* Form Actions */}
        <div className="sticky bottom-0 z-10 flex justify-end space-x-3 rounded-lg border-t bg-white p-4 shadow-lg md:static md:border-0 md:bg-transparent md:p-0 md:shadow-none">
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
            {profile ? t("profile.updateProfile") : t("profile.createProfile")}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ProfileForm;
