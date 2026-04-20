import React, { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { User } from '@workspace/api-client-react/src/generated/api.schemas';
import { useGetCurrentUser, getGetCurrentUserQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';

interface AuthContextType {
  user: User | null | undefined;
  isLoading: boolean;
  branchId: number | null;
  setBranchId: (id: number | null) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isManager: boolean;
  isCashier: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: user, isLoading, error } = useGetCurrentUser({
    query: {
      retry: false,
    },
  });

  const [branchId, setBranchId] = useState<number | null>(null);

  // Initialize branchId from user if it exists and we haven't set one yet
  useEffect(() => {
    if (user?.branchId && !branchId) {
      setBranchId(user.branchId);
    }
  }, [user, branchId]);

  const value = {
    user,
    isLoading,
    branchId,
    setBranchId,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isManager: user?.role === 'manager' || user?.role === 'admin',
    isCashier: user?.role === 'cashier' || user?.role === 'manager' || user?.role === 'admin',
  };

  return <AuthContext.val value={value}>{children}</AuthContext.val>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
