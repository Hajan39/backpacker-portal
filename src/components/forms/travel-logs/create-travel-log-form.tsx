import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "../../../contexts/auth/auth-context";
import { createTravelLog } from "../../../services/travel-logs/travel-logs-service";
import type { CreateTravelLogData } from "../../../types/travel-logs";
import { TravelLogVisibility } from "../../../types/travel-logs";
import { ErrorMessage } from "../../common/error-message";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";

interface CreateTravelLogFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function CreateTravelLogForm({
  onSuccess,
  onCancel,
}: CreateTravelLogFormProps) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateTravelLogData>({
    user_id: currentUser?.id || "",
    title: "",
    content: "",
    location: "",
    visibility: TravelLogVisibility.PRIVATE,
    photos: [],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      setError("You must be logged in to create a travel log");
      return;
    }

    if (!formData.title.trim()) {
      setError("Title is required");
      return;
    }

    if (!formData.content?.trim()) {
      setError("Content is required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await createTravelLog({
        ...formData,
        user_id: currentUser.id,
      });

      onSuccess?.();
      navigate({ to: "/user/travel-logs" });
    } catch (err) {
      console.error("Error creating travel log:", err);
      setError(
        err instanceof Error ? err.message : "Failed to create travel log"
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
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Title *
        </label>
        <Input
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g., My Adventure in Iceland"
          required
          type="text"
          value={formData.title}
        />
      </div>

      {/* Location */}
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Location
        </label>
        <Input
          onChange={(e) =>
            setFormData({ ...formData, location: e.target.value })
          }
          placeholder="e.g., Reykjavik, Iceland"
          type="text"
          value={formData.location || ""}
        />
      </div>

      {/* Content */}
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Story *
        </label>
        <Textarea
          onChange={(e) =>
            setFormData({ ...formData, content: e.target.value })
          }
          placeholder="Tell us about your experience..."
          required
          rows={8}
          value={formData.content || ""}
        />
      </div>

      {/* Visibility */}
      <div>
        <label className="mb-2 block font-medium text-gray-700 text-sm">
          Visibility
        </label>
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              checked={formData.visibility === TravelLogVisibility.PRIVATE}
              className="text-blue-600"
              name="visibility"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  visibility: e.target.value as TravelLogVisibility,
                })
              }
              type="radio"
              value={TravelLogVisibility.PRIVATE}
            />
            <span className="text-sm">🔒 Private (Only visible to you)</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              checked={formData.visibility === TravelLogVisibility.PUBLIC}
              className="text-blue-600"
              name="visibility"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  visibility: e.target.value as TravelLogVisibility,
                })
              }
              type="radio"
              value={TravelLogVisibility.PUBLIC}
            />
            <span className="text-sm">🌍 Public (Visible to everyone)</span>
          </label>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="flex gap-3">
        <button
          className="flex-1 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading}
          type="submit"
        >
          {loading ? "Creating..." : "Create Travel Log"}
        </button>
        <button
          className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50"
          onClick={handleCancel}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
