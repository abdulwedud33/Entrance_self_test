"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authApi } from "@/lib/api";

interface User {
  id: string;
  username: string;
  role: "ADMIN" | "STUDENT" | "INSTRUCTOR";
  fullName?: string | null;
  mustChangePassword?: boolean;
  student?: {
    id: string;
    fullName: string;
    studentId: string;
    gender: "MALE" | "FEMALE";
    stream: "NATURAL_SCIENCE" | "SOCIAL_SCIENCE";
  } | null;
  instructor?: {
    id: string;
    subject: { id: string; name: string };
  } | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refresh = async () => {
    try {
      const data = await authApi.me() as User;
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);

  // A temporary password must be replaced before anything else can be used.
  const pathname = usePathname();
  const mustChange = Boolean(user?.mustChangePassword) && pathname !== "/profile" && pathname !== "/login";
  useEffect(() => { if (mustChange) router.replace("/profile"); }, [mustChange, router]);

  const login = async (username: string, password: string) => {
    const data = await authApi.login(username, password) as { user: User };
    setUser(data.user);
    
    if (data.user.mustChangePassword) {
      router.push("/profile");
    } else if (data.user.role === "ADMIN") {
      router.push("/admin");
    } else if (data.user.role === "INSTRUCTOR") {
      router.push("/instructor");
    } else {
      router.push("/student");
    }
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refresh }}>
      {mustChange ? null : children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
