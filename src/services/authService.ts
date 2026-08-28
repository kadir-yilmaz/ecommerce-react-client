import { httpClient } from '../api/httpClient';
import type { TokenResponse } from '../models/auth';

export const authService = {
  async login(userNameOrEmail: string, password: string): Promise<TokenResponse> {
    return await httpClient.post<TokenResponse>({
      controller: 'auth',
      action: 'login'
    }, { userNameOrEmail, password });
  },

  async logout(): Promise<void> {
    try {
      await httpClient.post({
        controller: 'auth',
        action: 'logout'
      }, {});
    } catch (e) {
      console.error('Logout API call failed:', e);
    }
  },

  async refreshTokenLogin(refreshToken?: string): Promise<TokenResponse> {
    return await httpClient.post<TokenResponse>({
      controller: 'auth',
      action: 'refreshtokenlogin'
    }, { refreshToken: refreshToken || '' });
  }
};
