import { api } from "@/lib/api/client";
import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./types";

export const categoriesService = {
  getAll: (signal?: AbortSignal) => api.get<Category[]>("/categories", { signal }),

  create: (payload: CreateCategoryInput) =>
    api.post<Category>("/categories", payload),

  update: (id: string, payload: UpdateCategoryInput) =>
    api.patch<Category>(`/categories/${encodeURIComponent(id)}`, payload),

  remove: (id: string) =>
    api.delete<Category>(`/categories/${encodeURIComponent(id)}`),
};
