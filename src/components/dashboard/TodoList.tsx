import { useState, useRef } from "react";
import { MoreVertical, GripVertical } from "lucide-react";
import { Checkbox } from "../ui/Checkbox";
import type { Todo } from "../../types";

interface TodoListProps {
  todos: Todo[];
  onToggle: (id: string, completed: boolean) => void;
  onAddNew: () => void;
  onEdit: (todo: Todo) => void;
  onReorder?: (reorderedTodos: Todo[]) => void;
}

export function TodoList({
  todos,
  onToggle,
  onAddNew,
  onEdit,
  onReorder,
}: TodoListProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const dragNode = useRef<HTMLDivElement | null>(null);

  // Filter out completed todos (they get removed on refresh)
  const displayTodos = todos.filter((todo) => !todo.is_completed);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    dragNode.current = e.target as HTMLDivElement;
    e.dataTransfer.effectAllowed = "move";
    // Add a slight delay to allow the drag image to be captured
    setTimeout(() => {
      if (dragNode.current) {
        dragNode.current.style.opacity = "0.5";
      }
    }, 0);
  };

  const handleDragEnd = () => {
    if (dragNode.current) {
      dragNode.current.style.opacity = "1";
    }

    if (
      draggedIndex !== null &&
      dragOverIndex !== null &&
      draggedIndex !== dragOverIndex
    ) {
      const reordered = [...displayTodos];
      const [draggedItem] = reordered.splice(draggedIndex, 1);
      reordered.splice(dragOverIndex, 0, draggedItem);
      onReorder?.(reordered);
    }

    setDraggedIndex(null);
    setDragOverIndex(null);
    dragNode.current = null;
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null) return;
    if (index !== dragOverIndex) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = () => {
    // Keep the dragOverIndex to avoid flickering
  };

  return (
    <div className="bg-white/5 rounded-[24px] p-5 h-full flex flex-col relative overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-medium text-text-primary">To-do</h3>
        <button
          onClick={onAddNew}
          className="text-base font-medium text-accent-green"
        >
          + add new
        </button>
      </div>

      <div
        className="space-y-2 flex-1 overflow-y-auto scrollbar-hide pb-8"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {displayTodos.map((todo, index) => (
          <div
            key={todo.id}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragEnd={handleDragEnd}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            className={`flex items-center justify-between bg-bg-card px-3 py-4 rounded-[12px] cursor-grab active:cursor-grabbing transition-all ${
              dragOverIndex === index && draggedIndex !== index
                ? "border-2 border-accent-green"
                : ""
            } ${draggedIndex === index ? "opacity-50" : ""}`}
          >
            <div className="flex items-center gap-2">
              <GripVertical size={20} className="text-text-muted cursor-grab" />
            </div>
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Checkbox
                checked={todo.is_completed}
                onChange={(checked) => onToggle(todo.id, checked)}
              />
              <span
                className={`text-base truncate ${
                  todo.is_completed
                    ? "line-through text-text-secondary"
                    : "text-text-primary"
                }`}
              >
                {todo.title}
              </span>
            </div>
            <button
              onClick={() => onEdit(todo)}
              className="p-1 hover:bg-white/10 rounded-full transition-colors"
            >
              <MoreVertical size={24} className="text-text-primary" />
            </button>
          </div>
        ))}

        {displayTodos.length === 0 && (
          <p className="text-text-secondary text-center py-4">No todos yet</p>
        )}
      </div>

      {/* Gradient fade at bottom */}
      <div
        className="absolute bottom-0 left-0 right-0 h-12 pointer-events-none"
        style={{
          background: "linear-gradient(to top, #111214 0%, transparent 100%)",
        }}
      />

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}
