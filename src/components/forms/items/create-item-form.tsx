import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "../../../contexts/auth/auth-context";
import { ItemsService } from "../../../services/items/items-service";
import type { CreateItemData } from "../../../types/items";
import { ErrorMessage } from "../../common/error-message";
import { Input } from "../../ui/input";
import { Select } from "../../ui/select";
import { Textarea } from "../../ui/textarea";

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
      setError(err instanceof Error ? err.message : "Failed to create item");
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
          value={formData.title}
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
          Category
        </label>
        <Select
          onValueChange={(value) =>
            setFormData({
              ...formData,
              category: value,
            })
          }
          value={formData.category || ""}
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
        <label className="mb-1 block font-medium text-gray-700 text-sm">
          Condition
        </label>
        <Select
          onValueChange={(value) =>
            setFormData({
              ...formData,
              condition: value,
            })
          }
          value={formData.condition || ""}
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
          className="flex-1 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading}
          type="submit"
        >
          {loading ? "Creating..." : "Create Item"}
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
