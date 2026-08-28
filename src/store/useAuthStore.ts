import { create } from 'zustand';
import { jwtDecode } from 'jwt-decode';
import type { DecodedToken } from '../models/auth';
import { authService } from '../services/authService';
import { notify } from '../utils/notification';

interface AuthState {
  token: string | null;
  userName: string | null;
  userId: string | null;
  roles: string[];
  isAuthenticated: boolean;
  isAdmin: boolean;
  hasAdminAccess: boolean;
  isLoading: boolean;

  checkAuth: () => void;
  login: (userNameOrEmail: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  setToken: (token: string | null) => void;
}

function getInitialAuthState() {
  const token = localStorage.getItem('accessToken');
  if (!token) {
    return {
      token: null,
      userName: null,
      userId: null,
      roles: [] as string[],
      isAuthenticated: false,
      isAdmin: false,
      hasAdminAccess: false
    };
  }

  try {
    const decoded: DecodedToken = jwtDecode(token);
    const isExpired = decoded.exp ? decoded.exp * 1000 < Date.now() : false;

    if (isExpired) {
      localStorage.removeItem('accessToken');
      return {
        token: null,
        userName: null,
        userId: null,
        roles: [] as string[],
        isAuthenticated: false,
        isAdmin: false,
        hasAdminAccess: false
      };
    }

    const userName = decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || decoded.name || null;
    let rolesRaw = decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || decoded.roles || [];
    const roles = Array.isArray(rolesRaw) ? rolesRaw : rolesRaw ? [rolesRaw] : [];
    const userId = decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || decoded.nameidentifier || null;

    const isAdmin = roles.includes('Admin');
    const hasAdminAccess = roles.length > 0 && (roles.some((r) => r !== 'User') || isAdmin);

    return {
      token,
      userName,
      userId,
      roles,
      isAuthenticated: true,
      isAdmin,
      hasAdminAccess
    };
  } catch {
    localStorage.removeItem('accessToken');
    return {
      token: null,
      userName: null,
      userId: null,
      roles: [] as string[],
      isAuthenticated: false,
      isAdmin: false,
      hasAdminAccess: false
    };
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ...getInitialAuthState(),
  isLoading: false,

  checkAuth: () => {
    const state = getInitialAuthState();
    set(state);
  },

  login: async (userNameOrEmail: string, password: string) => {
    set({ isLoading: true });
    try {
      const res = await authService.login(userNameOrEmail, password);
      if (res && res.token && res.token.accessToken) {
        localStorage.setItem('accessToken', res.token.accessToken);
        get().checkAuth();
        notify.success('Giriş başarılı!', `Hoş geldiniz, ${get().userName || ''}`);
        set({ isLoading: false });
        return true;
      }
      set({ isLoading: false });
      return false;
    } catch (error: any) {
      set({ isLoading: false });
      notify.error('Giriş başarısız', error?.response?.data?.message || 'Kullanıcı adı veya şifre hatalı.');
      return false;
    }
  },

  logout: async () => {
    await authService.logout();
    localStorage.removeItem('accessToken');
    localStorage.removeItem('guest_basket_id');
    set({
      token: null,
      userName: null,
      userId: null,
      roles: [],
      isAuthenticated: false,
      isAdmin: false,
      hasAdminAccess: false
    });
    notify.info('Oturum kapatıldı.');
  },

  setToken: (token: string | null) => {
    if (token) {
      localStorage.setItem('accessToken', token);
    } else {
      localStorage.removeItem('accessToken');
    }
    get().checkAuth();
  }
}));
