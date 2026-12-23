import { useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { uploadPhotos } from "@/services/file-upload/upload-photos";
import { useAuth } from "../../../contexts/auth/auth-context";
import { createTravelLog } from "../../../services/travel-logs/travel-logs-service";
import type {
  CreateTravelLogData,
  TravelLogVisibility,
} from "../../../types/travel-logs";
import { ErrorMessage } from "../../common/error-message";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";

const ImageGalleryUpload = lazy(() =>
  import("@/components/forms/image-gallery-upload").then((m) => ({
    default: m.ImageGalleryUpload,
  }))
);
const MAX_PHOTOS = 10;

type CreateTravelLogFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function CreateTravelLogForm({
  onSuccess,
  onCancel,
}: CreateTravelLogFormProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

  const [formData, setFormData] = useState<CreateTravelLogData>({
    user_id: currentUser?.id || "",
    title: "",
    content: "",
    location: "",
    visibility: "PRIVATE",
    photos: [],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      setError(
        t(
          "travelLogs.errors.loginRequired",
          "You must be logged in to create a travel log"
        )
      );
      return;
    }

    if (!formData.title.trim()) {
      setError(t("travelLogs.errors.titleRequired", "Title is required"));
      return;
    }

    if (!formData.content?.trim()) {
      setError(t("travelLogs.errors.contentRequired", "Content is required"));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await createTravelLog({
        ...formData,
        user_id: currentUser.id,
        photos: [
          ...(formData.photos ?? []),
          ...(await uploadPhotos(photoFiles, currentUser.id, t)),
        ],
      });

      onSuccess?.();
    } catch (err) {
      console.error("Error creating travel log:", err);
      setError(
        err instanceof Error
          ? err.message
          : t("travelLogs.errors.createFailed", "Failed to create travel log")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      navigate({ to: "/user/travel-logs" });
    }
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      {/* Title */}
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="travel-log-title"
        >
          {t("travelLogs.form.title", "Title")} *
        </label>
        <Input
          id="travel-log-title"
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder={t(
            "travelLogs.form.titlePlaceholder",
            "e.g., My Adventure in Iceland"
          )}
          required
          type="text"
          value={formData.title}
        />
      </div>

      {/* Location */}
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="travel-log-location"
        >
          {t("travelLogs.form.location", "Location")}
        </label>
        <Input
          id="travel-log-location"
          onChange={(e) =>
            setFormData({ ...formData, location: e.target.value })
          }
          placeholder={t(
            "travelLogs.form.locationPlaceholder",
            "e.g., Reykjavik, Iceland"
          )}
          type="text"
          value={formData.location || ""}
        />
      </div>

      {/* Content */}
      <div>
        <label
          className="mb-1 block font-medium text-gray-700 text-sm"
          htmlFor="travel-log-content"
        >
          {t("travelLogs.form.story", "Story")} *
        </label>
        <Textarea
          id="travel-log-content"
          onChange={(e) =>
            setFormData({ ...formData, content: e.target.value })
          }
          placeholder={t(
            "travelLogs.form.storyPlaceholder",
            "Tell us about your experience..."
          )}
          required
          rows={8}
          value={formData.content || ""}
        />
      </div>

      {/* Visibility */}
      <div>
        <div className="mb-2 block font-medium text-gray-700 text-sm">
          {t("travelLogs.form.visibility", "Visibility")}
        </div>
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              checked={formData.visibility === "PRIVATE"}
              className="text-blue-600"
              name="visibility"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  visibility: e.target.value as TravelLogVisibility,
                })
              }
              type="radio"
              value="PRIVATE"
            />
            <span className="text-sm">
              {t("travelLogs.form.private", "🔒 Private (Only visible to you)")}
            </span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              checked={formData.visibility === "PUBLIC"}
              className="text-blue-600"
              name="visibility"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  visibility: e.target.value as TravelLogVisibility,
                })
              }
              type="radio"
              value="PUBLIC"
            />
            <span className="text-sm">
              {t("travelLogs.form.public", "🌍 Public (Visible to everyone)")}
            </span>
          </label>
        </div>
      </div>

      <div>
        <div className="mb-2 block font-medium text-gray-700 text-sm">
          {t("listings.form.photos", "Photos")}
        </div>
        <Suspense fallback={null}>
          <ImageGalleryUpload
            files={photoFiles}
            images={formData.photos ?? []}
            maxImages={MAX_PHOTOS}
            onChange={(photos, files) => {
              setPhotoFiles(files);
              setFormData({ ...formData, photos });
            }}
          />
        </Suspense>
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="flex gap-3">
        <button
          className="flex-1 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading}
          type="submit"
        >
          {loading
            ? t("travelLogs.creating", "Creating...")
            : t("travelLogs.create", "Create Travel Log")}
        </button>
        <button
          className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50"
          onClick={handleCancel}
          type="button"
        >
          {t("common.cancel", "Cancel")}
        </button>
      </div>
    </form>
  );
}
