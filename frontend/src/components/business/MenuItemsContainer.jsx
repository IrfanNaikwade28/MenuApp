import { useState } from "react";
import { Plus } from "lucide-react";
import { MenuAccordionItem } from "./MenuAccordionItem";

export const MenuItemsContainer = ({
  menuCategories,
  isEditable = false,
  canReorder = true,
  onEditSection,
  onAddSectionImage,
  onDeleteSectionImage,
  onEditItem,
  onAddItem,
  onAddSection,
  onReorderSections,
}) => {
  const [openId, setOpenId] = useState(menuCategories[0]?.id ?? null);
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const allowDrag = isEditable && canReorder && menuCategories.length > 1;

  const handleDragStart = (e, index) => {
    if (!allowDrag) return;
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
  };

  const handleDrop = (e, targetIndex) => {
    if (!allowDrag) return;
    e.preventDefault();
    const fromIndex =
      dragIndex !== null
        ? dragIndex
        : Number(e.dataTransfer.getData("text/plain"));

    if (Number.isNaN(fromIndex) || fromIndex === targetIndex) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }

    const next = [...menuCategories];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDragIndex(null);
    setOverIndex(null);
    onReorderSections?.(next.map((c) => c.id));
  };

  if (menuCategories.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center justify-center py-8 text-center">
        <h3 className="text-lg font-semibold text-primary">No dishes found</h3>

        <p className="mt-1 text-sm text-secondary">
          Try searching with a different dish or category.
        </p>

        {isEditable && (
          <button
            type="button"
            onClick={onAddSection}
            className="mt-4 inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-4 w-4" />
            Add Menu Section
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="py-3 flex flex-col gap-2">
      <div className="flex flex-col gap-2">
        {menuCategories.map((category, index) => (
          <div
            key={category.id}
            draggable={allowDrag}
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={(e) => {
              if (!allowDrag) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (overIndex !== index) setOverIndex(index);
            }}
            onDragLeave={() => {
              if (overIndex === index) setOverIndex(null);
            }}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
            className={`rounded-xl transition ${
              overIndex === index && dragIndex !== index
                ? "ring-2 ring-primary/40"
                : ""
            } ${dragIndex === index ? "opacity-50" : ""}`}
          >
            <MenuAccordionItem
              category={category}
              isOpen={openId === category.id}
              onToggle={() =>
                setOpenId((prev) => (prev === category.id ? null : category.id))
              }
              isEditable={isEditable}
              onEditSection={onEditSection}
              onAddSectionImage={onAddSectionImage}
              onDeleteSectionImage={onDeleteSectionImage}
              onEditItem={onEditItem}
              onAddItem={onAddItem}
            />
          </div>
        ))}
      </div>

      {isEditable && (
        <button
          type="button"
          onClick={onAddSection}
          className="mt-2 flex items-center justify-center gap-1 rounded-xl border border-dashed border-gray-300 bg-white py-3 text-xs font-medium text-primary hover:bg-gray-50"
        >
          <Plus className="h-4 w-4" />
          Add Menu Section
        </button>
      )}
    </div>
  );
};
