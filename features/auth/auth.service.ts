import { api } from "@/lib/api/client";
import type { AuthUser, LoginRequest, LoginResponse } from "./types";

export const authService = {
  login: (payload: LoginRequest) =>
    api.post<LoginResponse>("/auth/login", payload),

  logout: () => api.post<void>("/auth/logout"),

  getMe: (signal?: AbortSignal) => api.get<AuthUser>("/auth/me", { signal }),
};
