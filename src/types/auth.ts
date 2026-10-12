// 認証APIの型（doc-repo/03-api/api-design.md「Authentication API」に準拠）

export type AuthProvider = "GOOGLE" | "EMAIL";

// GET /me
export type Me = {
  id: string;
  nickname: string;
  iconUrl: string | null;
  provider: AuthProvider;
};

// POST /auth/login
export type LoginRequest = {
  email: string;
  password: string;
};

// POST /auth/register
export type RegisterRequest = {
  email: string;
  password: string;
  nickname: string;
};

// POST /auth/login・/auth/refresh のレスポンス
export type AuthResponse = {
  accessTokenExpiresAt: string;
};
