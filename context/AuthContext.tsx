"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { toast } from "sonner";
import { AuthResponse, User } from "@/lib/auth";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const userLoadedRef = useRef(false);
  const router = useRouter();

  const setTokens = (access: string, refresh: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("accessToken", access);
      localStorage.setItem("refreshToken", refresh);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const { data } = await api.post<AuthResponse>("/auth/login", {
        email,
        password,
      });
      setUser(data.user);
      setTokens(data.accessToken, data.refreshToken);
      toast.success("Logged in successfully");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Login failed");
      throw e;
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const { data } = await api.post<AuthResponse>("/auth/register", {
        name,
        email,
        password,
      });
      setUser(data.user);
      setTokens(data.accessToken, data.refreshToken);
      toast.success("Account created");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Registration failed");
      throw e;
    }
  };

  const logout = useCallback(() => {
    setUser(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      toast.success("Logged out");
      if (window.location.pathname !== "/login") {
        router.push("/login");
      }
      // Dispatch event so other contexts (chat) can halt background refresh
      window.dispatchEvent(new Event("auth:logged_out"));
    }
  }, [router]);

  const fetchMe = useCallback(async () => {
    if (userLoadedRef.current) return;
    try {
      const { data } = await api.get<{ success: boolean; data: User }>(
        "/auth/me"
      );
      setUser(data.data);
      userLoadedRef.current = true;
    } catch {
      // ignore
    }
  }, []);

  const refresh = useCallback(async () => {
    if (typeof window === "undefined") return;
    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) return;
    try {
      const { data } = await api.post<{
        success: boolean;
        accessToken: string;
      }>("/auth/refresh", { refreshToken });
      if (data.accessToken) {
        localStorage.setItem("accessToken", data.accessToken);
        if (!userLoadedRef.current) await fetchMe();
      }
    } catch (e) {
      logout();
    }
  }, [fetchMe]);

  useEffect(() => {
    (async () => {
      if (typeof window !== "undefined") {
        const token = localStorage.getItem("accessToken");
        if (token && !userLoadedRef.current) {
          try {
            const mod = await import("jwt-decode");
            const payload: any = mod.jwtDecode
              ? mod.jwtDecode(token)
              : (mod as any)(token);
            if (payload?.sub) {
              setUser(
                (prev) =>
                  prev || {
                    _id: payload.sub,
                    name: "",
                    email: "",
                    role: (payload.role as any) || "user",
                  }
              );
            }
          } catch {}
        }
      }
      await fetchMe();
      setLoading(false);
    })();
    // Listen for global logout events (triggered by api interceptor on 401)
    const handler = () => logout();
    if (typeof window !== "undefined") {
      window.addEventListener("auth:logout", handler);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("auth:logout", handler);
      }
    };
  }, [fetchMe]);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used within AuthProvider");
  return ctx;
};
