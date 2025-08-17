import axios from "axios";

// Central Axios instance; backend mounts routes at /auth and /chat
const api = axios.create({
  baseURL: "http://localhost:5000",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error?.response?.status === 401 && typeof window !== "undefined") {
      const refresh = localStorage.getItem("refreshToken");
      if (refresh && !error.config.__isRetryRequest) {
        try {
          const r = await api.post<{ success: boolean; accessToken: string }>(
            "/auth/refresh",
            { refreshToken: refresh }
          );
          const newAccess = r.data.accessToken;
          (error.config as any).__isRetryRequest = true;
          localStorage.setItem("accessToken", newAccess);
          error.config.headers = error.config.headers || {};
          error.config.headers.Authorization = `Bearer ${newAccess}`;
          return api.request(error.config);
        } catch {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          // Broadcast logout so AuthContext can clear state
          window.dispatchEvent(new Event("auth:logout"));
          if (!window.location.pathname.startsWith("/login")) {
            window.location.href = "/login";
          }
        }
      }
    } else if (error?.response?.status === 401) {
      // No refresh token available; ensure logout broadcast
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        window.dispatchEvent(new Event("auth:logout"));
        if (!window.location.pathname.startsWith("/login")) {
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
