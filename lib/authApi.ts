import api from "./api";
import { AuthResponse } from "./auth";

export const authApi = {
  register: (name: string, email: string, password: string, role?: string) =>
    api.post<AuthResponse>("/auth/register", { name, email, password, role }),
  login: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { email, password }),
  refresh: (refreshToken: string) =>
    api.post<{ success: boolean; accessToken: string }>("/auth/refresh", {
      refreshToken,
    }),
  logout: (refreshToken: string) =>
    api.post<{ success: boolean; message: string }>("/auth/logout", {
      refreshToken,
    }),
};

export default authApi;
