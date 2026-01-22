import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { API_CONFIG, getFullUrl } from '../config/api';
import { useFetch } from './useFetch';

interface RegisterData {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

interface LoginData {
  email: string;
  password: string;
}

interface AuthResponse {
  user: any;
  accessToken: string;
  refreshToken: string;
}

export const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setAuth, logout } = useAuthStore();
  const { request } = useFetch();

  const register = async (data: RegisterData) => {
    setLoading(true);
    setError(null);
    try {
      const result = await request<AuthResponse>(
        getFullUrl(API_CONFIG.ENDPOINTS.AUTH.REGISTER),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          credentials: 'include',
          retries: 2
        }
      );

      setAuth(result.user, result.accessToken, result.refreshToken);
      return result.user;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const login = async (data: LoginData) => {
    setLoading(true);
    setError(null);
    try {
      const result = await request<AuthResponse>(
        getFullUrl(API_CONFIG.ENDPOINTS.AUTH.LOGIN),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          credentials: 'include',
          retries: 2
        }
      );

      setAuth(result.user, result.accessToken, result.refreshToken);
      return result.user;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { register, login, logout, loading, error };
};
