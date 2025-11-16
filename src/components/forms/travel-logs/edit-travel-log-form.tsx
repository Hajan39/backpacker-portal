import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { updateTravelLog } from "../../../services/travel-logs/travel-logs-service";
import type {
  TravelLog,
  UpdateTravelLogData,
} from "../../../types/travel-logs";
import { TravelLogVisibility } from "../../../types/travel-logs";
import { ErrorMessage } from "../../common/error-message";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";

interface EditTravelLogFormProps {
  log: TravelLog;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function EditTravelLogForm({
  log,
  onSuccess,
  onCancel,
}: EditTravelLogFormProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<UpdateTravelLogData>({
    title: log.title,
    content: log.content,
    location: log.location,
    visibility: log.visibility,
  });

  useEffect(() => {
    setFormData({
      title: log.title,
      content: log.content,
      location: log.location,
      visibility: log.visibility,
    });
  }, [log]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title?.trim()) {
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
      await updateTravelLog(log.id, formData);

      onSuccess?.();
      navigate({ to: "/user/travel-logs" });
    } catch (err) {
      console.error("Error updating travel log:", err);
      setError(
        err instanceof Error ? err.message : "Failed to update travel log"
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
          required
          type="text"
          value={formData.title || ""}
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
          {loading ? "Saving..." : "Save Changes"}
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
