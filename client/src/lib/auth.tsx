import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

interface AuthContextType {
  assignee: string | null;
  login: (name: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [assignee, setAssignee] = useState<string | null>(() => {
    return sessionStorage.getItem("assignee");
  });

  const login = useCallback((name: string) => {
    sessionStorage.setItem("assignee", name);
    setAssignee(name);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem("assignee");
    setAssignee(null);
  }, []);

  return (
    <AuthContext.Provider value={{ assignee, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
