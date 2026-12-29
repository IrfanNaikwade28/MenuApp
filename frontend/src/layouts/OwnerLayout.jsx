import { Navigate, Outlet } from "react-router-dom";
import { Store } from "lucide-react";
import Profile from "../assets/icons/profile.svg";
import { BottomNav } from "../components/common/BottomNav";
import { useAuth } from "../context/AuthContext";

const ownerNavItems = [
  {
    label: "Businesses",
    path: "/owner/manage",
    IconComponent: Store,
  },
  {
    label: "Profile",
    path: "/owner/profile",
    icon: Profile,
  },
];

export const OwnerLayout = () => {
  const { isOwner } = useAuth();

  if (!isOwner) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <Outlet />
      <BottomNav items={ownerNavItems} />
    </>
  );
};
