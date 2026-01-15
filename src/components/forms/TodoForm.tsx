import { useState, useEffect } from "react";
import { ListTodo, Pencil } from "lucide-react";
import { Button, Input, Modal } from "../ui";

interface TodoFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; due_date: string | null }) => Promise<void>;
  initialData?: {
    title: string;
    due_date: string | null;
  };
}

export function TodoForm({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}: TodoFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: initialData?.title || "",
    due_date: initialData?.due_date || "",
  });

  const isEditing = !!initialData;

  // Update form data when initialData changes
  useEffect(() => {
    if (isOpen) {
      setFormData({
        title: initialData?.title || "",
        due_date: initialData?.due_date || "",
      });
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    setLoading(true);
    try {
      await onSubmit({
        title: formData.title,
        due_date: formData.due_date || null,
      });
      onClose();
      setFormData({ title: "", due_date: "" });
    } catch (error) {
      console.error("Failed to save todo:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header with icon */}
        <div className="flex items-center gap-4 mb-2">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center ${isEditing ? "bg-white/10" : "bg-accent-green/20"}`}
          >
            {isEditing ? (
              <Pencil size={28} className="text-white" />
            ) : (
              <ListTodo size={28} className="text-accent-green" />
            )}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">
              {isEditing ? "Edit Todo" : "Add Todo"}
            </h2>
            <p className="text-base text-white/60">
              {isEditing ? "Update your task" : "Add a new task to your list"}
            </p>
          </div>
        </div>

        <Input
          label="Task"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="What do you need to do?"
          required
        />

        <Input
          label="Due Date (optional)"
          type="date"
          value={formData.due_date}
          onChange={(e) =>
            setFormData({ ...formData, due_date: e.target.value })
          }
        />

        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="flex-1"
            size="lg"
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading} className="flex-1" size="lg">
            {loading ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
