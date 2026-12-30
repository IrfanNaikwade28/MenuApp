import { Pencil } from "lucide-react";

export const EditButton = ({ onClick, label = "Edit", className = "" }) => {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-primary shadow-sm transition hover:bg-gray-100 active:scale-95 ${className}`}
    >
      <Pencil className="h-3.5 w-3.5" />
    </button>
  );
};
