import { useState } from "react";
import { GripVertical, Plus, X } from "lucide-react";

export const SortableListInput = ({
  label,
  items = [],
  onChange,
  placeholder = "Enter value",
  addLabel = "Add",
}) => {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const handleUpdate = (index, value) => {
    const next = [...items];
    next[index] = value;
    onChange(next);
  };

  const handleAdd = () => {
    onChange([...items, ""]);
  };

  const handleRemove = (index) => {
    onChange(items.filter((_, idx) => idx !== index));
  };

  const handleDrop = (targetIndex) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }
    const next = [...items];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, moved);
    onChange(next);
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-medium text-secondary">
          {label}
        </label>
      )}

      <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
        {items.map((value, index) => (
          <div
            key={index}
            draggable
            onDragStart={(e) => {
              setDragIndex(index);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(index));
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (overIndex !== index) setOverIndex(index);
            }}
            onDragLeave={() => {
              if (overIndex === index) setOverIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              handleDrop(index);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
            className={`flex items-center gap-2 rounded-lg border bg-white px-2 py-1.5 transition ${
              overIndex === index && dragIndex !== index
                ? "border-primary bg-gray-50"
                : "border-gray-200"
            } ${dragIndex === index ? "opacity-50" : ""}`}
          >
            <span
              title="Drag to reorder"
              className="cursor-grab text-secondary active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" />
            </span>

            <input
              type="text"
              value={value}
              onChange={(e) => handleUpdate(index, e.target.value)}
              placeholder={placeholder}
              className="min-w-0 flex-1 bg-transparent text-sm text-primary outline-none"
            />

            <button
              type="button"
              onClick={() => handleRemove(index)}
              title="Remove"
              aria-label="Remove"
              className="rounded-full p-1 text-secondary hover:bg-red-50 hover:text-red-500"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 py-2 text-xs font-medium text-primary hover:bg-gray-50"
      >
        <Plus className="h-3.5 w-3.5" />
        {addLabel}
      </button>
    </div>
  );
};
