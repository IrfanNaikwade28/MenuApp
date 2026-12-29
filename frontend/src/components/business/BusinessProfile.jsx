import {
  ArrowLeft,
  Favorite,
  FavoriteFilled,
  Share,
  Menu,
} from "../../constants/icons";
import { BusinessCard } from "./BusinessCard";
import { useNavigate, useLocation } from "react-router-dom";

export const BusinessProfile = ({
  business,
  isFavorite,
  onFavoriteToggle,
  isEditable = false,
  onEdit,
  onBack,
  onLogout,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  if (!business) {
    return (
      <div className="p-4 text-center">
        <h2 className="text-lg font-semibold">Business not found</h2>
      </div>
    );
  }
  const handleShare = async () => {
    const currentUrl = `${window.location.origin}${location.pathname}`;

    if (navigator.share) {
      await navigator.share({
        title: business.name,
        text: `Check out ${business.name}`,
        url: currentUrl,
      });
    } else {
      await navigator.clipboard.writeText(currentUrl);
      alert("Link copied!");
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex justify-between items-center px-1">
        <div className="left flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (onBack) {
                onBack();
              } else if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate("/");
              }
            }}
          >
            <ArrowLeft className="w-7 h-7 cursor-pointer text-primary" />
          </button>
          {isEditable && (
            <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-medium text-green-700">
              Owner Edit Mode
            </span>
          )}
        </div>
        <div className="right flex items-center gap-4">
          {isEditable ? (
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-primary hover:bg-gray-50"
            >
              Logout
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onFavoriteToggle}
                className="transition-transform duration-150 active:scale-90"
              >
                {isFavorite ? (
                  <FavoriteFilled className="h-6 w-6 scale-105 text-red-400" />
                ) : (
                  <Favorite className="h-6 w-6 text-primary" />
                )}
              </button>
              <button onClick={handleShare} type="button">
                <Share className="w-6 h-6 text-primary" />
              </button>
              <Menu className="w-6 h-6 text-primary" />
            </>
          )}
        </div>
      </div>
      <div className="flex flex-col mt-4">
        <BusinessCard
          business={business}
          disableNavigation
          isEditable={isEditable}
          onEdit={onEdit}
        />
      </div>
    </div>
  );
};
