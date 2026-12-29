const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const getMenus = async () => {
  const res = await fetch(`${API_BASE_URL}/api/menus`);
  if (!res.ok) throw new Error("Failed to load menus");
  return res.json();
};

export const getMenuById = async (id) => {
  const res = await fetch(`${API_BASE_URL}/api/menus/${id}`);
  if (!res.ok) return null;
  return res.json();
};
