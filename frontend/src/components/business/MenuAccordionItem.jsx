import { GripVertical, Plus, X } from "lucide-react";
import { AccordionItem } from "../ui/accordion/AccordionItem";
import { MenuListItem } from "./MenuListItem";
import { EditButton } from "../owner/EditButton";

export const MenuAccordionItem = ({
  category,
  isOpen,
  onToggle,
  isEditable = false,
  maxImages = 5,
  onEditSection,
  onAddSectionImage,
  onDeleteSectionImage,
  onEditItem,
  onAddItem,
}) => {
  const canAddImage = (category.categoryImages?.length || 0) < maxImages;

  return (
    <AccordionItem
      title={
        <span className="inline-flex items-center gap-2">
          {isEditable && (
            <span
              title="Drag to reorder section"
              className="cursor-grab text-secondary active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" />
            </span>
          )}
          <span>
            {category.name} ({category.items.length})
          </span>
          {isEditable && (
            <EditButton
              label={`Edit ${category.name}`}
              onClick={() => onEditSection?.(category)}
              className="h-6 w-6"
            />
          )}
        </span>
      }
      headerTextStyling="text-lg"
      className="rounded-xl border border-gray-200 bg-back-secondary py-4"
      headerStyle="px-4"
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <div className="mt-3 flex h-20 w-full items-center gap-2 overflow-x-auto pt-1 remove-scrollbar">
        {category.categoryImages.map((item, index) => (
          <div key={item.id ?? index} className="relative h-16 w-16 shrink-0">
            <img
              loading="lazy"
              className="h-16 w-16 rounded-[14px] object-cover"
              src={item.image}
            />
            {isEditable && (
              <button
                type="button"
                title="Delete photo"
                aria-label="Delete photo"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteSectionImage?.(category, index);
                }}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-red-500 text-white shadow-sm transition hover:bg-red-600 active:scale-95"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        ))}
        {isEditable && canAddImage && (
          <button
            type="button"
            onClick={() => onAddSectionImage?.(category)}
            title="Upload section image"
            className="flex h-16 min-w-16 flex-col items-center justify-center rounded-[14px] border border-dashed border-gray-300 bg-white text-[10px] font-medium text-primary hover:bg-gray-50"
          >
            <Plus className="h-4 w-4" />
            Photo
          </button>
        )}
      </div>
      <div className="flex flex-col gap-3 pb-2">
        {category.items.map((item) => (
          <MenuListItem
            key={item.id}
            item={item}
            isEditable={isEditable}
            onEdit={(it) => onEditItem?.(category, it)}
          />
        ))}
        {isEditable && (
          <button
            type="button"
            onClick={() => onAddItem?.(category)}
            className="mt-1 flex items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 bg-white py-2 text-xs font-medium text-primary hover:bg-gray-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Item
          </button>
        )}
      </div>
    </AccordionItem>
  );
};
