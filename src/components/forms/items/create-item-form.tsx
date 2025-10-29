import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { CreateItemData } from "../../../types/items";
import { ItemsService } from "../../../services/items/items-service";
import { useAuth } from "../../../contexts/auth/auth-context";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { Select } from "../../ui/select";
import { ErrorMessage } from "../../common/error-message";

interface CreateItemFormProps {
    onSuccess?: () => void;
    onCancel?: () => void;
}

export function CreateItemForm({ onSuccess, onCancel }: CreateItemFormProps) {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState<CreateItemData>({
        title: "",
        description: "",
        category: "",
        condition: "",
        photos: [],
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!currentUser) {
            setError("You must be logged in to create an item");
            return;
        }

        if (!formData.title.trim()) {
            setError("Item name is required");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            await ItemsService.createItem(formData, currentUser.id);

            onSuccess?.();
            navigate({ to: "/user/items" });
        } catch (err) {
            console.error("Error creating item:", err);
            setError(
                err instanceof Error ? err.message : "Failed to create item"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        if (onCancel) {
            onCancel();
        } else {
            navigate({ to: "/user/items" });
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Item Name *
                </label>
                <Input
                    type="text"
                    value={formData.title}
                    onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder="e.g., Camping Tent"
                    required
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                </label>
                <Textarea
                    value={formData.description || ""}
                    onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Describe your item..."
                    rows={4}
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                </label>
                <Select
                    value={formData.category || ""}
                    onValueChange={(value) =>
                        setFormData({
                            ...formData,
                            category: value,
                        })
                    }
                >
                    <option value="">Select a category</option>
                    <option value="electronics">Electronics</option>
                    <option value="clothing">Clothing</option>
                    <option value="books">Books</option>
                    <option value="sports">Sports</option>
                    <option value="home">Home</option>
                    <option value="tools">Tools</option>
                    <option value="other">Other</option>
                </Select>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Condition
                </label>
                <Select
                    value={formData.condition || ""}
                    onValueChange={(value) =>
                        setFormData({
                            ...formData,
                            condition: value,
                        })
                    }
                >
                    <option value="">Select condition</option>
                    <option value="new">New</option>
                    <option value="like_new">Like New</option>
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                    <option value="poor">Poor</option>
                </Select>
            </div>

            {error && <ErrorMessage message={error} />}

            <div className="flex gap-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "Creating..." : "Create Item"}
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

