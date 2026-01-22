import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
}

interface AuthStore {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  token?: string; // для совместимости
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>((set) => {
  const accessToken = localStorage.getItem('accessToken');
  
  return {
    user: null,
    accessToken: accessToken,
    refreshToken: localStorage.getItem('refreshToken'),
    token: accessToken || undefined, // для совместимости
    
    setAuth: (user, accessToken, refreshToken) => {
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      set({ user, accessToken, refreshToken, token: accessToken });
    },

    logout: () => {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      set({ user: null, accessToken: null, refreshToken: null, token: undefined });
    }
  };
});
