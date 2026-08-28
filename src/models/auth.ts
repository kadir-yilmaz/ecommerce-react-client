export interface Token {
  accessToken: string;
  expiration: Date | string;
  refreshToken: string;
}

export interface TokenResponse {
  token: Token;
}

export interface DecodedToken {
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'?: string;
  name?: string;
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string | string[];
  roles?: string | string[];
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'?: string;
  nameidentifier?: string;
  exp?: number;
  [key: string]: any;
}
