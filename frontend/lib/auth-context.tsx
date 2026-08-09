"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "./api";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  onboardingComplete?: boolean;
  goal?: string;
  fitnessScore?: number;
  streaks?: { current: number; longest: number };
  dietaryPreference?: string;
  allergies?: string[];
  workoutLocation?: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, expectedRole?: "user" | "admin") => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  async function refreshUser() {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setUser(null);
        return;
      }
      const { data } = await api.get("/auth/me");
      setUser(data.user);
    } catch {
      localStorage.removeItem("token");
      setUser(null);
    }
  }

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(email: string, password: string, expectedRole?: "user" | "admin") {
    const { data } = await api.post("/auth/login", { email, password });
    if (expectedRole && data.user.role !== expectedRole) {
      if (expectedRole === "admin") {
        throw new Error("Access denied: This account does not have administrator privileges.");
      } else {
        throw new Error("This is an administrator account. Please select Admin Login.");
      }
    }
    localStorage.setItem("token", data.token);
    setUser(data.user);
    // Role-based redirect
    if (data.user.role === "admin") {
      router.push("/admin");
    } else {
      router.push(data.user.onboardingComplete ? "/dashboard" : "/onboarding");
    }
  }

  async function register(name: string, email: string, password: string) {
    const { data } = await api.post("/auth/register", { name, email, password });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    router.push("/onboarding");
  }

  function logout() {
    localStorage.removeItem("token");
    setUser(null);
    router.push("/login");
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
