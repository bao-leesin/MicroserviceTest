import { userApi } from '@/apis/user';
import { AuthContext } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { useContext } from "react";

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

// Custom hook to get current user info using TanStack Query
export const useUser = () => {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["userInfo", "haahlslak"],
    queryFn: () => userApi.getCurrentUser().then(res => res.data),
    enabled: !!token,
    staleTime: 5 * 60 * 1000, // 5 phút
    retry: false,
  });
};