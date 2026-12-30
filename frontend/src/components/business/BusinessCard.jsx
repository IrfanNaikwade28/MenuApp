import { useNavigate } from "react-router-dom";
import { Star, Location, Clock, Tick, Direction } from "../../constants/icons";
import { EditButton } from "../owner/EditButton";

export const BusinessCard = ({
  business,
  disableNavigation = false,
  isEditable = false,
  onEdit,
}) => {
  const navigate = useNavigate();

  const handleBusinessCard = () => {
    if (!disableNavigation) {
      navigate(`/business/${business.id}`);
    }
  };
  const handleDirections = () => {
    navigate(`/?business=${business.id}`);
  };

  return (
    <div
      onClick={handleBusinessCard}
      className="overflow-hidden text-left rounded-2xl border border-gray-200 bg-back-secondary cursor-pointer"
    >
      {/* Image */}
      <div className="relative">
        <img
          src={business.coverImage}
          alt="Business"
          loading="lazy"
          className="h-32 w-full object-cover"
        />

        {/* Cover image edit pencil */}
        {isEditable && (
          <EditButton
            label="Change cover image"
            onClick={() => onEdit?.("coverImage")}
            className="absolute right-3 bottom-3"
          />
        )}

        {/* Cuisines */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md bg-white px-3 py-1 text-xs text-primary shadow">
          <span>{business.cuisines.slice(0, 3).join(" | ")}</span>
          {isEditable && (
            <EditButton
              label="Edit cuisines"
              onClick={() => onEdit?.("cuisines")}
              className="h-5 w-5"
            />
          )}
        </div>

        {/* Rating */}
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-green-600 px-2">
          <span className="flex gap-1 items-center text-xs font-semibold text-white">
            <Star className="w-3 h-3 text-white" />
            {business.rating}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-4 p-4">
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-xl font-bold text-primary">
                {business.name}
              </h3>
              {isEditable && (
                <EditButton
                  label="Edit business name"
                  onClick={() => onEdit?.("identity")}
                  className="h-6 w-6"
                />
              )}
            </div>

            <div className="mt-1 flex items-center gap-1">
              <Location className="h-3 w-3 shrink-0" />

              <p className="truncate text-xs font-light text-primary">
                {business.address.area} , {business.address.city}
              </p>
              {isEditable && (
                <EditButton
                  label="Edit location"
                  onClick={() => onEdit?.("address")}
                  className="h-5 w-5 ml-1"
                />
              )}
            </div>
          </div>

          <div className="ml-3 shrink-0 text-right">
            <div className="flex items-center justify-end gap-1">
              {isEditable && (
                <EditButton
                  label="Edit open hours & status"
                  onClick={() => onEdit?.("hours")}
                  className="h-5 w-5 mr-1"
                />
              )}
              <Clock
                className={`h-3 w-3 shrink-0 ${business.openingHours.isOpen ? "text-green-600" : "text-red-600"}`}
              />
              <span
                className={`text-sm font-medium ${business.openingHours.isOpen ? "text-green-600" : "text-red-600"}`}
              >
                {business.openingHours.isOpen ? "Open" : "Closed"}
              </span>
            </div>

            <p className="mt-1 text-es font-medium text-primary">
              {business.openingHours.open} to {business.openingHours.close}
            </p>
          </div>
        </div>

        {/* Bottom */}
        <div className="flex items-center justify-between gap-3">
          {/* Tags (loaded from API: business.features) */}
          <div className="flex flex-1 items-center gap-2 overflow-x-scroll pr-1 remove-scrollbar">
            {(business.features || []).map((feature, index) => (
              <div
                key={index}
                className="flex shrink-0 items-center gap-1 rounded-md bg-white px-2 py-1 text-xss"
              >
                <Tick className="h-3 w-3 shrink-0" />
                <span className="truncate">{feature}</span>
              </div>
            ))}
            {isEditable && (
              <EditButton
                label="Edit features"
                onClick={() => onEdit?.("features")}
                className="h-6 w-6"
              />
            )}
          </div>
          {/* Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDirections();
            }}
            className="flex shrink-0 items-center gap-1 rounded-md bg-primary px-3 py-1 text-xss text-white transition-all duration-150 active:scale-95"
          >
            <Direction className="h-3 w-3" />
            Get Directions
          </button>
        </div>
      </div>
    </div>
  );
};
