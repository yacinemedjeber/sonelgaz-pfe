import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  initials: string;
  phone?: string;
  address?: string;
  meters?: any[];
  nin?: string;
  completedTips?: number[];
  identity_status?: 'pending' | 'verified' | 'rejected' | 'none';
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password: string, name: string, meters: any[], nin?: string, id_image?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<{ success: boolean; error?: string }>;
  sendVerificationCode: (userId: string) => Promise<{ success: boolean; error?: string; _debug_code?: string; mail_sent?: boolean; mail_error?: string }>;
  verifyCode: (userId: string, code: string) => Promise<{ success: boolean; error?: string }>;
  verifyDocument: (userId: string, image: string, documentType: string) => Promise<{ success: boolean; error?: string; nin_found?: string | null; nin_match?: boolean }>;
  saveRejectedInfo: (payload: { id: string, nin: string, meters: any[] }) => Promise<{ success: boolean; error?: string }>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

const API_BASE = import.meta.env.BASE_URL + 'api';

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check local storage for persistent session
    const storedUser = localStorage.getItem('sonelgaz_user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        // Validate session with backend
        fetch(`${API_BASE}/auth.php?action=getUserStatus`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: parsed.id })
        })
        .then(res => res.json())
        .then(data => {
          if (!data.success) {
            setUser(null);
            localStorage.removeItem('sonelgaz_user');
          } else {
            setUser(data.user);
            localStorage.setItem('sonelgaz_user', JSON.stringify(data.user));
          }
        })
        .catch(err => console.error('Session validation failed', err))
        .finally(() => setIsLoading(false));
      } catch (e) {
        console.error('Failed to parse stored user', e);
        localStorage.removeItem('sonelgaz_user');
        setIsLoading(false);
      }
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch(`${API_BASE}/auth.php?action=login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      
      if (data.success) {
        setUser(data.user);
        localStorage.setItem('sonelgaz_user', JSON.stringify(data.user));
        return { success: true };
      } else {
        return { success: false, error: data.message };
      }
    } catch (error: any) {
      return { success: false, error: "Network error connecting to the server" };
    }
  };

  const register = async (email: string, password: string, name: string, meters: any[], nin?: string, id_image?: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch(`${API_BASE}/auth.php?action=register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, meters, nin, id_image })
      });
      const rawText = await response.text();
      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch (parseErr) {
        console.error('Server response was not valid JSON:', rawText);
        return { success: false, error: `Server error: ${rawText.substring(0, 150)}` };
      }
      
      if (data.success) {
        setUser(data.user);
        localStorage.setItem('sonelgaz_user', JSON.stringify(data.user));
        return { success: true };
      } else {
        return { success: false, error: data.message };
      }
    } catch (error: any) {
      return { success: false, error: "Network error: Could not reach the server. Make sure XAMPP is running." };
    }
  }

  const logout = async () => {
    localStorage.removeItem('sonelgaz_user');
    setUser(null);
  };

  const updateProfile = async (data: Partial<User>): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'no_user' };
    
    try {
      // Create an optimistic update for local state
      const updatedUser = { ...user, ...data };
      
      const response = await fetch(`${API_BASE}/auth.php?action=updateProfile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id, ...data })
      });
      
      const resData = await response.json();
      
      if (resData.success) {
        setUser(updatedUser);
        localStorage.setItem('sonelgaz_user', JSON.stringify(updatedUser));
        return { success: true };
      } else {
        return { success: false, error: resData.message };
      }
    } catch (error: any) {
      // Fallback: still update locally if server fails (for demo purposes)
      const updatedUser = { ...user, ...data };
      setUser(updatedUser);
      localStorage.setItem('sonelgaz_user', JSON.stringify(updatedUser));
      return { success: true, error: "Server disconnected, updated locally" };
    }
  };

  const verifyCode = async (userId: string, code: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch(`${API_BASE}/auth.php?action=verifyCode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, code })
      });
      const data = await response.json();
      return data;
    } catch (error: any) {
      return { success: false, error: "Network error connecting to the server" };
    }
  };

  const sendVerificationCode = async (userId: string): Promise<{ success: boolean; error?: string; _debug_code?: string; mail_sent?: boolean; mail_error?: string }> => {
    try {
      const response = await fetch(`${API_BASE}/auth.php?action=sendVerificationCode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId })
      });
      const data = await response.json();
      return data;
    } catch (error: any) {
      return { success: false, error: "Network error connecting to the server" };
    }
  };

  const verifyDocument = async (userId: string, image: string, documentType: string): Promise<{ success: boolean; error?: string; nin_found?: string | null; nin_match?: boolean }> => {
    try {
      const response = await fetch(`${API_BASE}/identity.php?action=verifyDocument`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, image, documentType })
      });
      const data = await response.json();
      if (!data.success) {
        return { success: false, error: data.message, nin_found: data.nin_found, nin_match: data.nin_match };
      }
      return data;
    } catch (error: any) {
      return { success: false, error: 'Network error connecting to the server' };
    }
  };

  const saveRejectedInfo = async (payload: { id: string, nin: string, meters: any[] }): Promise<{ success: boolean, error?: string }> => {
    try {
        const response = await fetch(`${API_BASE}/auth.php?action=save_rejected_info`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (data.success) {
            setUser(data.user);
            localStorage.setItem('sonelgaz_user', JSON.stringify(data.user));
            return { success: true };
        } else {
            return { success: false, error: data.message };
        }
    } catch (error: any) {
        return { success: false, error: 'Network error connecting to the server' };
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: user !== null,
    login,
    register,
    logout,
    updateProfile,
    sendVerificationCode,
    verifyCode,
    verifyDocument,
    saveRejectedInfo,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
