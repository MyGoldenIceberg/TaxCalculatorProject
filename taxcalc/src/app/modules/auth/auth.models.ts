export interface LoginRequest { username: string; password: string; rememberMe?: boolean; }

export interface AuthTokens { accessToken: string; refreshToken?: string | null; expiresAtUtc?: string | null; }

export interface LoginApiResponse {
  payload: { token: string; expiresAt: string };
  totalCount: number;
  errors: string[];
  hasErrors: boolean;
  code: number;
  description: string;
}
