import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getGetCurrentUserQueryOptions,
  getGetCurrentUserQueryKey,
  useLogout,
} from "@workspace/api-client-react";

interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  role: "admin" | "manager" | "cashier";
  branchId: number | null;
  branchName: string | null;
  isActive: boolean;
  createdAt: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  logout: () => void;
  selectedBranchId: number | null;
  setSelectedBranchId: (id: number | null) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  logout: () => {},
  selectedBranchId: null,
  setSelectedBranchId: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);

  const { data: user, isLoading } = useQuery({
    ...getGetCurrentUserQueryOptions(),
    retry: false,
  });

  const logoutMutation = useLogout();

  const logout = () => {
    logoutMutation.mutate({}, {
      onSettled: () => {
        queryClient.clear();
        window.location.href = "/";
      }
    });
  };

  useEffect(() => {
    if (user && (user as any).branchId) {
      setSelectedBranchId((user as any).branchId);
    }
  }, [user]);

  return (
    <AuthContext.Provider value={{
      user: user as AuthUser | null,
      isLoading,
      logout,
      selectedBranchId,
      setSelectedBranchId,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
