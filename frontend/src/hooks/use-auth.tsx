"use client";

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ApiError, authApi } from "@/lib/api";
import { DASHBOARD_PATHS, startEarly } from "@/lib/early";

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
    gender: "MALE" | "FEMALE" | null;
    stream: "NATURAL_SCIENCE" | "SOCIAL_SCIENCE";
  } | null;
  instructor?: {
    id: string;
    subject: { id: string; name: string };
  } | null;
}

/** The first page for this user. */
export const homeOf = (user: User) =>
  user.mustChangePassword ? "/profile" : { ADMIN: "/admin", INSTRUCTOR: "/instructor", STUDENT: "/student" }[user.role];

interface AuthContextType {
  user: User | null;
  loading: boolean;
  /** Why it is not known who is signed in, for example without internet. */
  failed: string;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  /** After `failed`: loads again from the start. */
  retry: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState("");
  const router = useRouter();

  const refresh = useCallback(async () => {
    try {
      const data = await authApi.me() as User;
      setUser(data);
      setFailed("");
    } catch (err) {
      // Only the server's refusal means signed out. Without an answer the user stays as they were.
      const refused = err instanceof ApiError && err.status !== undefined && [401, 403, 404].includes(err.status);
      if (refused) setUser(null);
      setFailed(refused ? "" : (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const retry = useCallback(() => { setFailed(""); setLoading(true); void refresh(); }, [refresh]);
  useEffect(() => { void refresh(); }, [refresh]);

  // A temporary password must be replaced before anything else can be used.
  const pathname = usePathname();
  const mustChange = Boolean(user?.mustChangePassword) && pathname !== "/profile" && pathname !== "/login";
  useEffect(() => { if (mustChange) router.replace("/profile"); }, [mustChange, router]);

  const login = async (username: string, password: string) => {
    const data = await authApi.login(username, password) as { user: User };
    const home = homeOf(data.user);
    // The data sets out while the page opens.
    if (home in DASHBOARD_PATHS) startEarly(DASHBOARD_PATHS[home as keyof typeof DASHBOARD_PATHS]);
    setUser(data.user);
    router.push(home);
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, loading, failed, login, logout, refresh, retry }}>
      {mustChange ? null : children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
