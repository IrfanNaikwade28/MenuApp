import { EditButton } from "../owner/EditButton";

export const MenuListItem = ({ item, isEditable = false, onEdit }) => {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="text-sm tracking-wide text-primary">{item.name}</div>

      <div className="flex items-center gap-2">
        <div className="text-sm text-primary">₹{item.price}</div>
        {isEditable && (
          <EditButton
            label={`Edit ${item.name}`}
            onClick={() => onEdit?.(item)}
            className="h-6 w-6"
          />
        )}
      </div>
    </div>
  );
};
