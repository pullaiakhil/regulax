import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export type UserRole = "officer" | "admin";

export interface AuthUser {
  name: string;
  email: string;
  role: UserRole;
  title: string;
  avatar?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, password: string, role: UserRole) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
}

const OFFICER_CREDENTIALS = { email: "ravi.sharma@hdfc.com", password: "officer123" };
const ADMIN_CREDENTIALS = { email: "admin@regulax.ai", password: "admin@123" };

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const stored = localStorage.getItem("regulax_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem("regulax_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("regulax_user");
    }
  }, [user]);

  const login = (email: string, password: string, role: UserRole): boolean => {
    if (role === "officer") {
      if (email === OFFICER_CREDENTIALS.email && password === OFFICER_CREDENTIALS.password) {
        setUser({
          name: "Ravi Sharma",
          email,
          role: "officer",
          title: "Chief Compliance Officer",
        });
        return true;
      }
    } else if (role === "admin") {
      if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
        setUser({
          name: "System Admin",
          email,
          role: "admin",
          title: "Platform Administrator",
        });
        return true;
      }
    }
    return false;
  };

  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
