export type UserRole = "ADMIN" | "SELLER";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  expiresIn: number;
  user: AuthUser;
}

export type AuthStatus =
  | "idle"
  | "loading"
  | "authenticated"
  | "unauthenticated"
  | "error";

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrador",
  SELLER: "Vendedor",
};
