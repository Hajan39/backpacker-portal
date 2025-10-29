import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { Item, UpdateItemData, ItemCategory, ItemCondition } from "../../../types/items";
import { ITEM_CATEGORY, ITEM_CONDITION } from "../../../types/items";
import { ItemsService } from "../../../services/items/items-service";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { Select } from "../../ui/select";
import { ErrorMessage } from "../../common/error-message";

interface EditItemFormProps {
    item: Item;
    onSuccess?: () => void;
    onCancel?: () => void;
}

export function EditItemForm({ item, onSuccess, onCancel }: EditItemFormProps) {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState<UpdateItemData>({
        title: item.title,
        description: item.description,
        category: item.category,
        condition: item.condition || undefined,
        photos: item.photos || undefined,
    });

    useEffect(() => {
        setFormData({
            title: item.title,
            description: item.description,
            category: item.category,
            condition: item.condition || undefined,
            photos: item.photos || undefined,
        });
    }, [item]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.title?.trim()) {
            setError("Item name is required");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            await ItemsService.updateItem(item.id, formData);

            onSuccess?.();
            navigate({ to: "/user/items" });
        } catch (err) {
            console.error("Error updating item:", err);
            setError(
                err instanceof Error ? err.message : "Failed to update item"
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
                    value={formData.title || ""}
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
                    Type
                </label>
                <Select
                    value={formData.category || ""}
                    onValueChange={(value) =>
                        setFormData({
                            ...formData,
                            category: value as ItemCategory,
                        })
                    }
                >
                    <option value="">Select a type</option>
                    <option value={ITEM_CATEGORY.ELECTRONICS}>Electronics</option>
                    <option value={ITEM_CATEGORY.CLOTHING}>Clothing</option>
                    <option value={ITEM_CATEGORY.BOOKS}>Books</option>
                    <option value={ITEM_CATEGORY.SPORTS}>Sports</option>
                    <option value={ITEM_CATEGORY.HOME}>Home</option>
                    <option value={ITEM_CATEGORY.TOOLS}>Tools</option>
                    <option value={ITEM_CATEGORY.OTHER}>Other</option>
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
                            condition: value as ItemCondition,
                        })
                    }
                >
                    <option value="">Select condition</option>
                    <option value={ITEM_CONDITION.NEW}>New</option>
                    <option value={ITEM_CONDITION.LIKE_NEW}>Like New</option>
                    <option value={ITEM_CONDITION.GOOD}>Good</option>
                    <option value={ITEM_CONDITION.FAIR}>Fair</option>
                    <option value={ITEM_CONDITION.POOR}>Poor</option>
                </Select>
            </div>


            {error && <ErrorMessage message={error} />}

            <div className="flex gap-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "Saving..." : "Save Changes"}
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

