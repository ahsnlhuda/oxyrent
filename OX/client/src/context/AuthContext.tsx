import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, RoleName, Branch } from '../types';
import api from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  branches: Branch[];
  fetchBranches: () => Promise<void>;
  login: (token: string, user: User) => void;
  logout: () => void;
  quickSwitchRole: (roleName: RoleName) => Promise<void>;
  hasRole: (roles: RoleName[]) => boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('oxyrent_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('oxyrent_token'));
  const [activeBranchId, setActiveBranchId] = useState<string>('');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchBranches = async () => {
    if (!token) return;
    try {
      const res = await api.get('/branches');
      setBranches(res.data);
      if (res.data.length > 0) {
        // If current activeBranchId is invalid or empty, set to first branch or user's branch
        const exists = res.data.some((b: Branch) => b.id === activeBranchId);
        if (!activeBranchId || !exists) {
          const defaultBranch = res.data.find((b: Branch) => b.id === user?.branchId) || res.data[0];
          if (defaultBranch) {
            setActiveBranchId(defaultBranch.id);
          }
        }
      }
    } catch (err) {
      console.error('Fetch branches error:', err);
    }
  };

  useEffect(() => {
    if (token) {
      api.get('/auth/me')
        .then((res) => {
          setUser(res.data);
          localStorage.setItem('oxyrent_user', JSON.stringify(res.data));
          if (!activeBranchId && res.data.branchId) {
            setActiveBranchId(res.data.branchId);
          }
        })
        .catch(() => {
          logout();
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchBranches();
    }
  }, [token]);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    if (newUser.branchId) {
      setActiveBranchId(newUser.branchId);
    }
    localStorage.setItem('oxyrent_token', newToken);
    localStorage.setItem('oxyrent_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setBranches([]);
    setActiveBranchId('');
    localStorage.removeItem('oxyrent_token');
    localStorage.removeItem('oxyrent_user');
  };

  const quickSwitchRole = async (roleName: RoleName) => {
    try {
      setIsLoading(true);
      const res = await api.post('/auth/quick-login', { roleName });
      login(res.data.token, res.data.user);
    } catch (err) {
      console.error('Quick switch error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const hasRole = (roles: RoleName[]): boolean => {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        activeBranchId,
        setActiveBranchId,
        branches,
        fetchBranches,
        login,
        logout,
        quickSwitchRole,
        hasRole,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
