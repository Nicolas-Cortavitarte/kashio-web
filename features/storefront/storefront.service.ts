import type { ProductImage } from "@/features/products/types";
import { api } from "@/lib/api/client";
import type { PaginatedResponse } from "@/lib/api/types";
import type {
  CreateOrderInput,
  PublicOrder,
  PublicProduct,
  PublicProductQueryParams,
  PublicProductVariant,
} from "./types";

export const storefrontService = {
  getProducts: (params?: PublicProductQueryParams, signal?: AbortSignal) =>
    api.get<PaginatedResponse<PublicProduct>>("/products", {
      query: params
        ? {
            page: params.page,
            limit: params.limit,
            search: params.search,
            categoryId: params.categoryId,
            categorySlug: params.categorySlug,
          }
        : undefined,
      signal,
    }),

  getProductBySlug: (slug: string, signal?: AbortSignal) =>
    api.get<PublicProduct>(`/products/${encodeURIComponent(slug)}`, { signal }),

  getProductImages: (productId: string, signal?: AbortSignal) =>
    api.get<ProductImage[]>(
      `/products/${encodeURIComponent(productId)}/images`,
      { signal }
    ),

  getProductVariants: (productId: string, signal?: AbortSignal) =>
    api.get<PublicProductVariant[]>(
      `/products/${encodeURIComponent(productId)}/variants`,
      { signal }
    ),

  createOrder: (payload: CreateOrderInput) =>
    api.post<PublicOrder>("/orders", payload),

  trackOrder: (orderCode: string, phone: string, signal?: AbortSignal) =>
    api.get<PublicOrder>(
      `/orders/track/${encodeURIComponent(orderCode.trim())}`,
      {
        query: { phone: phone.trim() },
        signal,
      }
    ),
};
