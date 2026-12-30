import { useNavigate } from "react-router-dom";
import { Mail, Phone, MessageCircle, Store, LogOut } from "lucide-react";
import { PageHeader } from "../../components/common/PageHeader";
import { useAuth } from "../../context/AuthContext";

export const OwnerProfilePage = () => {
  const navigate = useNavigate();
  const { owner, logout } = useAuth();

  if (!owner) return null;

  const fullName = [owner.first_name, owner.middel_name, owner.last_name]
    .filter(Boolean)
    .join(" ") || "Business Owner";

  const businessCount = owner.business_uids?.length || (owner.business_uid ? 1 : 0);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen px-3 pt-3 pb-28">
      <PageHeader title="Owner Profile" showBack={false} />

      <div className="mt-4 rounded-2xl border border-gray-200 bg-back-secondary p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-lg font-bold text-primary">
            {fullName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-primary">
              {fullName}
            </h2>
            <p className="text-xs text-secondary">Owner ID: {owner.o_uid}</p>
          </div>
        </div>

        <div className="mt-5 space-y-3 border-t border-gray-200 pt-4 text-sm text-primary">
          <div className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 text-secondary" />
            <span>{owner.email || "Not set"}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Phone className="h-4 w-4 text-secondary" />
            <span>{owner.contact || "Not set"}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MessageCircle className="h-4 w-4 text-secondary" />
            <span>{owner.whatsapp || "Not set"}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Store className="h-4 w-4 text-secondary" />
            <span>
              {businessCount} {businessCount === 1 ? "Business" : "Businesses"}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate("/owner/manage")}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3 text-sm font-medium text-primary hover:bg-gray-50"
      >
        <Store className="h-4 w-4" />
        Manage My Businesses
      </button>

      <button
        type="button"
        onClick={handleLogout}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white py-3 text-sm font-medium text-red-600 hover:bg-red-50"
      >
        <LogOut className="h-4 w-4" />
        Logout
      </button>
    </div>
  );
};
