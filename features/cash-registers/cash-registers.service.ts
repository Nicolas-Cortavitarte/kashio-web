import { api } from "@/lib/api/client";
import type { PaginatedResponse } from "@/lib/api/types";
import type {
  CashRegister,
  CashRegisterDetail,
  CashRegisterQueryParams,
  CloseCashRegisterInput,
  OpenCashRegisterInput,
} from "./types";

export const cashRegistersService = {
  getCurrent: (signal?: AbortSignal) =>
    api.get<CashRegisterDetail | null>("/cash-registers/current", { signal }),

  getAll: (params?: CashRegisterQueryParams, signal?: AbortSignal) =>
    api.get<PaginatedResponse<CashRegister>>("/cash-registers", {
      query: params
        ? {
            page: params.page,
            limit: params.limit,
            status: params.status,
          }
        : undefined,
      signal,
    }),

  getById: (id: string, signal?: AbortSignal) =>
    api.get<CashRegisterDetail>(
      `/cash-registers/${encodeURIComponent(id)}`,
      { signal }
    ),

  open: (payload: OpenCashRegisterInput) =>
    api.post<CashRegister>("/cash-registers/open", payload),

  close: (id: string, payload: CloseCashRegisterInput) =>
    api.post<CashRegisterDetail>(
      `/cash-registers/${encodeURIComponent(id)}/close`,
      payload
    ),
};
