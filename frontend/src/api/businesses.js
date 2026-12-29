const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const getBusinesses = async () => {
  const res = await fetch(`${API_BASE_URL}/api/businesses`);
  if (!res.ok) throw new Error("Failed to load businesses");
  return res.json();
};

export const getBusinessById = async (id) => {
  const res = await fetch(`${API_BASE_URL}/api/businesses/${id}`);
  if (!res.ok) return null;
  return res.json();
};

export const getCuisines = async () => {
  const res = await fetch(`${API_BASE_URL}/api/cuisines`);
  if (!res.ok) throw new Error("Failed to load cuisines");
  return res.json();
};
