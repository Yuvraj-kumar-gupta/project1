import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { toast } from 'sonner@2.0.3';

interface User {
  id: string;
  email: string;
  name?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => void;
  getAccessToken: () => string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Mock user - always authenticated
  const [user] = useState<User>({
    id: 'mock-user-id',
    email: 'user@example.com',
    name: 'Demo User'
  });
  const [isLoading, setIsLoading] = useState(true);
  const [accessToken] = useState<string>(publicAnonKey);

  useEffect(() => {
    // Simulate loading then set user as authenticated
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    // Mock login - always succeeds
    toast.success('Successfully logged in!');
    return true;
  };

  const register = async (email: string, password: string, name: string): Promise<boolean> => {
    // Mock registration - always succeeds
    toast.success('Account created successfully!');
    return true;
  };

  const logout = () => {
    // Mock logout - no actual logout since user is always authenticated
    toast.success('Logged out successfully');
  };

  const getAccessToken = () => accessToken;

  const value = {
    user,
    isLoading,
    login,
    register,
    logout,
    getAccessToken,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}