import { api } from "@/lib/api/client";
import type { CreateUserInput, StaffUser } from "./types";

export const usersService = {
  getAll: (signal?: AbortSignal) => api.get<StaffUser[]>("/users", { signal }),

  getById: (id: string, signal?: AbortSignal) =>
    api.get<StaffUser>(`/users/${encodeURIComponent(id)}`, { signal }),

  create: (payload: CreateUserInput) => api.post<StaffUser>("/users", payload),
};
