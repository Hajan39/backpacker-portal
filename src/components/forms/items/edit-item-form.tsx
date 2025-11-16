import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ItemsService } from "../../../services/items/items-service";
import type {
  Item,
  ItemCategory,
  ItemCondition,
  UpdateItemData,
} from "../../../types/items";
import { ITEM_CATEGORY, ITEM_CONDITION } from "../../../types/items";
import { ErrorMessage } from "../../common/error-message";
import { Input } from "../../ui/input";
import { Select } from "../../ui/select";
import { Textarea } from "../../ui/textarea";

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
      setError(err instanceof Error ? err.message : "Failed to update item");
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
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Item Name *
        </label>
        <Input
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g., Camping Tent"
          required
          type="text"
          value={formData.title || ""}
        />
      </div>

      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Description
        </label>
        <Textarea
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          placeholder="Describe your item..."
          rows={4}
          value={formData.description || ""}
        />
      </div>

      <div>
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Type
        </label>
        <Select
          onValueChange={(value) =>
            setFormData({
              ...formData,
              category: value as ItemCategory,
            })
          }
          value={formData.category || ""}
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
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Condition
        </label>
        <Select
          onValueChange={(value) =>
            setFormData({
              ...formData,
              condition: value as ItemCondition,
            })
          }
          value={formData.condition || ""}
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
