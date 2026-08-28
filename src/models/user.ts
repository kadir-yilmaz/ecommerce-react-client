export interface User {
  id?: string;
  nameSurname: string;
  userName: string;
  email: string;
  password?: string;
  passwordConfirm?: string;
}

export interface CreateUser {
  succeeded: boolean;
  message: string;
}

export interface UserProfile {
  id: string;
  nameSurname: string;
  userName: string;
  email: string;
  emailConfirmed: boolean;
  phoneNumber?: string;
  createdDate?: string | Date;
}
