import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { CreateTravelLogData } from "../../../types/travel-logs";
import { TravelLogVisibility } from "../../../types/travel-logs";
import { createTravelLog } from "../../../services/travel-logs/travel-logs-service";
import { useAuth } from "../../../contexts/auth/auth-context";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { ErrorMessage } from "../../common/error-message";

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
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                </label>
                <Input
                    type="text"
                    value={formData.title}
                    onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder="e.g., My Adventure in Iceland"
                    required
                />
            </div>

            {/* Location */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location
                </label>
                <Input
                    type="text"
                    value={formData.location || ""}
                    onChange={(e) =>
                        setFormData({ ...formData, location: e.target.value })
                    }
                    placeholder="e.g., Reykjavik, Iceland"
                />
            </div>

            {/* Content */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Story *
                </label>
                <Textarea
                    value={formData.content || ""}
                    onChange={(e) =>
                        setFormData({ ...formData, content: e.target.value })
                    }
                    placeholder="Tell us about your experience..."
                    rows={8}
                    required
                />
            </div>

            {/* Visibility */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Visibility
                </label>
                <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="radio"
                            name="visibility"
                            value={TravelLogVisibility.PRIVATE}
                            checked={formData.visibility === TravelLogVisibility.PRIVATE}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    visibility: e.target.value as TravelLogVisibility,
                                })
                            }
                            className="text-blue-600"
                        />
                        <span className="text-sm">
                            🔒 Private (Only visible to you)
                        </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="radio"
                            name="visibility"
                            value={TravelLogVisibility.PUBLIC}
                            checked={formData.visibility === TravelLogVisibility.PUBLIC}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    visibility: e.target.value as TravelLogVisibility,
                                })
                            }
                            className="text-blue-600"
                        />
                        <span className="text-sm">
                            🌍 Public (Visible to everyone)
                        </span>
                    </label>
                </div>
            </div>

            {error && <ErrorMessage message={error} />}

            <div className="flex gap-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "Creating..." : "Create Travel Log"}
                </button>
                <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}

