import { api } from "@/lib/api/client";
import type { PaginatedResponse } from "@/lib/api/types";
import type { OrdersQueryParams, StaffOrder } from "./types";

export const ordersService = {
  getAll: (params?: OrdersQueryParams, signal?: AbortSignal) =>
    api.get<PaginatedResponse<StaffOrder>>("/orders", {
      query: params
        ? {
            page: params.page,
            limit: params.limit,
            status: params.status,
            paymentMethod: params.paymentMethod,
            deliveryType: params.deliveryType,
            customerPhone: params.customerPhone,
          }
        : undefined,
      signal,
    }),

  getById: (id: string, signal?: AbortSignal) =>
    api.get<StaffOrder>(`/orders/${encodeURIComponent(id)}`, { signal }),

  confirm: (id: string) =>
    api.post<StaffOrder>(`/orders/${encodeURIComponent(id)}/confirm`),

  deliver: (id: string) =>
    api.post<StaffOrder>(`/orders/${encodeURIComponent(id)}/deliver`),

  cancel: (id: string) =>
    api.post<StaffOrder>(`/orders/${encodeURIComponent(id)}/cancel`),
};
