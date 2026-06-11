import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import axios from 'axios';
import api from '../api/axios';

interface AuthUser {
  id:       number;
  name:     string;
  role:     string;
  branchId: number | null;
}

interface AuthContextType {
  user:    AuthUser | null;
  loading: boolean;
  login:   (userData: AuthUser, accessToken: string) => void;
  logout:  () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function tryRefresh() {
      try {
        await axios.post('http://localhost:3000/api/auth/refresh', {}, { withCredentials: true });
        const response = await api.get('/api/auth/me');
        setUser(response.data as AuthUser);
        localStorage.setItem('user', JSON.stringify(response.data));
        return true;
      } catch {
        return false;
      }
    }

    async function restoreAuth() {
      const storedToken = localStorage.getItem('accessToken');
      if (storedToken) {
        try {
          const response = await api.get('/api/auth/me');
          setUser(response.data as AuthUser);
          localStorage.setItem('user', JSON.stringify(response.data));
          return;
        } catch {
          // fall through to refresh
        }
      }
      const refreshed = await tryRefresh();
      if (!refreshed) {
        setUser(null);
        localStorage.removeItem('user');
        localStorage.removeItem('accessToken');
      }
    }

    void restoreAuth().finally(() => setLoading(false));
  }, []);

  function login(userData: AuthUser, accessToken: string) {
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('accessToken', accessToken);
    setUser(userData);
  }

  async function logout() {
    try { await api.post('/api/auth/logout'); } catch { /* best-effort */ }
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
