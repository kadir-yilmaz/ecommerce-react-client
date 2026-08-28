import { httpClient } from '../api/httpClient';
import type { User, CreateUser, UserProfile } from '../models/user';

export const userService = {
  async create(user: User): Promise<CreateUser> {
    return await httpClient.post<CreateUser>({
      controller: 'users'
    }, user);
  },

  async getUserProfile(): Promise<UserProfile> {
    return await httpClient.get<UserProfile>({
      controller: 'users',
      action: 'profile'
    });
  },

  async updateUserProfile(userName: string, email: string, nameSurname: string): Promise<any> {
    return await httpClient.put({
      controller: 'users',
      action: 'profile'
    }, { userName, email, nameSurname });
  },

  async changePassword(userId: string, oldPassword: string, newPassword: string, newPasswordConfirm: string): Promise<any> {
    return await httpClient.post({
      controller: 'users',
      action: 'change-password'
    }, { userId, oldPassword, newPassword, newPasswordConfirm });
  },

  async sendEmailConfirmation(): Promise<any> {
    return await httpClient.post({
      controller: 'users',
      action: 'send-email-confirmation'
    }, {});
  },

  async confirmEmail(userId: string, code: string): Promise<any> {
    return await httpClient.post({
      controller: 'users',
      action: 'confirm-email'
    }, { userId, code });
  },

  async passwordReset(email: string): Promise<any> {
    return await httpClient.post({
      controller: 'auth',
      action: 'password-reset'
    }, { email });
  },

  async updatePassword(userId: string, resetToken: string, password: string, passwordConfirm: string): Promise<any> {
    return await httpClient.post({
      controller: 'users',
      action: 'update-password'
    }, { userId, resetToken, password, passwordConfirm });
  }
};
