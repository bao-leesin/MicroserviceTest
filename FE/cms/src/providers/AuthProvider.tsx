import { AuthContext } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { ReactNode, useEffect, useState } from 'react';
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token")
  );
  const queryClient = useQueryClient();

  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }, [token]);

  const login = (newToken: string) => {
    setToken(newToken);
    queryClient.invalidateQueries({ queryKey: ["userInfo"] });
  };

  const logout = () => {
    setToken(null);
    localStorage.removeItem("token");
    queryClient.removeQueries({ queryKey: ["userInfo"] });
  };

  return (
    <AuthContext.Provider
      value={{ token, isAuthenticated: !!token, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};