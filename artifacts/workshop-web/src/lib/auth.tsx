import { createContext, useContext, useEffect, useState } from "react";
import { User } from "@workspace/api-client-react/api.schemas";
import { setAuthTokenGetter } from "@workspace/api-client-react/custom-fetch";

type AuthContextType = {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem("workshop_token");
    const storedUser = localStorage.getItem("workshop_user");
    
    if (storedToken && storedUser) {
      setToken(storedToken);
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem("workshop_user");
        localStorage.removeItem("workshop_token");
      }
    }
    
    setAuthTokenGetter(() => {
      const t = localStorage.getItem("workshop_token");
      return t ? t : null;
    });

    setIsLoading(false);
  }, []);

  const login = (newUser: User, newToken: string) => {
    setUser(newUser);
    setToken(newToken);
    localStorage.setItem("workshop_user", JSON.stringify(newUser));
    localStorage.setItem("workshop_token", newToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("workshop_user");
    localStorage.removeItem("workshop_token");
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
