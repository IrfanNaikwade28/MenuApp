import { getStoredToken } from "./auth";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const authHeaders = (isJson = true) => {
  const token = getStoredToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (isJson) headers["Content-Type"] = "application/json";
  return headers;
};

const handleResponse = async (res) => {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
};

export const getOwnerBusinesses = async () => {
  const res = await fetch(`${API_BASE_URL}/api/owner/businesses`, {
    headers: authHeaders(false),
  });
  return handleResponse(res);
};

export const saveBusinessFull = async (businessUid, payload) => {
  const res = await fetch(`${API_BASE_URL}/api/businesses/${businessUid}/full`, {
    method: "PUT",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const uploadBusinessImage = async (businessUid, file, folder = "businesses") => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(
    `${API_BASE_URL}/api/uploads/${businessUid}?folder=${encodeURIComponent(folder)}`,
    {
      method: "POST",
      headers: authHeaders(false),
      body: formData,
    },
  );
  return handleResponse(res);
};

export const updateBusiness = async (businessUid, payload) => {
  const res = await fetch(`${API_BASE_URL}/api/businesses/${businessUid}`, {
    method: "PUT",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const createSection = async (businessUid, payload) => {
  const res = await fetch(`${API_BASE_URL}/api/businesses/${businessUid}/sections`, {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const updateSection = async (sectionUid, payload) => {
  const res = await fetch(`${API_BASE_URL}/api/sections/${sectionUid}`, {
    method: "PUT",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const deleteSection = async (sectionUid) => {
  const res = await fetch(`${API_BASE_URL}/api/sections/${sectionUid}`, {
    method: "DELETE",
    headers: authHeaders(true),
  });
  return handleResponse(res);
};

export const reorderSections = async (businessUid, sectionIds) => {
  const res = await fetch(
    `${API_BASE_URL}/api/businesses/${businessUid}/sections/reorder`,
    {
      method: "PUT",
      headers: authHeaders(true),
      body: JSON.stringify({ sectionIds }),
    },
  );
  return handleResponse(res);
};

export const createItem = async (sectionUid, payload) => {
  const res = await fetch(`${API_BASE_URL}/api/sections/${sectionUid}/items`, {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const createSpecialItem = async (businessUid, payload) => {
  const res = await fetch(`${API_BASE_URL}/api/businesses/${businessUid}/special-items`, {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const updateItem = async (itemUid, payload) => {
  const res = await fetch(`${API_BASE_URL}/api/items/${itemUid}`, {
    method: "PUT",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const deleteItem = async (itemUid) => {
  const res = await fetch(`${API_BASE_URL}/api/items/${itemUid}`, {
    method: "DELETE",
    headers: authHeaders(true),
  });
  return handleResponse(res);
};
