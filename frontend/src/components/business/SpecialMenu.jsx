import { Plus } from "lucide-react";
import { Accordion } from "../ui/accordion/Accordion";
import { AccordionItem } from "../ui/accordion/AccordionItem";
import { Slider } from "../ui/slider/Slider";
import { SpecialMenuCard } from "./SpecialMenuCard";

export const SpecialMenu = ({
  items,
  isEditable = false,
  maxItems = 5,
  onEditItem,
  onAddItem,
}) => {
  const canAddMore = items.length < maxItems;

  return (
    <div className="mt-7">
      <Accordion defaultOpen={0}>
        <AccordionItem
          title="Today's Special Menu"
          subtitle="Choose from our today's special menu"
          className="text-primary"
          headerTextStyling="text-xl"
          headerStyle="px-2"
        >
          <Slider className="mt-3">
            {items.map((item) => (
              <SpecialMenuCard
                key={item.id}
                item={item}
                isEditable={isEditable}
                onEdit={onEditItem}
              />
            ))}
            {isEditable && canAddMore && (
              <button
                type="button"
                onClick={onAddItem}
                className="flex h-28 w-36 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gray-300 bg-white text-xs font-medium text-primary hover:bg-gray-50"
              >
                <Plus className="h-5 w-5" />
                Add Special
              </button>
            )}
          </Slider>
        </AccordionItem>
      </Accordion>
    </div>
  );
};
