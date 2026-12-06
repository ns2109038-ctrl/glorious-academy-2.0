import axios from "axios";

// Use relative /api endpoint so Vite proxy automatically routes to backend
// whether accessed from localhost, mobile phone on Wi-Fi, or public tunnel!
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api"
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ga_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes("/auth/")) {
      localStorage.removeItem("ga_token");
      localStorage.removeItem("ga_user");
    }
    return Promise.reject(error);
  }
);

export async function safeGet(url, fallback) {
  try {
    const { data } = await api.get(url);
    return data;
  } catch {
    return fallback;
  }
}