const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const TOKEN_KEY = "mymenu_owner_token";
const OWNER_KEY = "mymenu_owner_data";

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY) || null;

export const getStoredOwner = () => {
  try {
    const raw = localStorage.getItem(OWNER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const ownerLogin = async (email, password) => {
  const res = await fetch(`${API_BASE_URL}/api/auth/owner/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Invalid email or password");
  }

  const data = await res.json();
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(OWNER_KEY, JSON.stringify(data.owner));
  return data;
};

export const getCurrentSession = async () => {
  const token = getStoredToken();
  if (!token) return null;

  const res = await fetch(`${API_BASE_URL}/api/auth/owner/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    logOut();
    return null;
  }

  const owner = await res.json();
  localStorage.setItem(OWNER_KEY, JSON.stringify(owner));
  return { token, owner };
};

export const logOut = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(OWNER_KEY);
};

// Keep existing stubs for future customer auth
export const userLogin = async () => ({});
export const userRegister = async () => ({});
