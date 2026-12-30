import { api } from "@/lib/api/client";
import type { PaginatedResponse } from "@/lib/api/types";
import type {
  AdminProduct,
  AdminProductVariant,
  CreateProductImageInput,
  CreateProductInput,
  CreateProductVariantInput,
  ProductImage,
  ProductQueryParams,
  UpdateProductImageInput,
  UpdateProductInput,
  UpdateProductVariantInput,
} from "./types";

export const productsService = {
  getAdminList: (params?: ProductQueryParams, signal?: AbortSignal) =>
    api.get<PaginatedResponse<AdminProduct>>("/products/admin", {
      query: params
        ? {
            page: params.page,
            limit: params.limit,
            search: params.search,
            categoryId: params.categoryId,
            categorySlug: params.categorySlug,
            isActive: params.isActive,
          }
        : undefined,
      signal,
    }),

  getAdminById: (id: string, signal?: AbortSignal) =>
    api.get<AdminProduct>(`/products/admin/${encodeURIComponent(id)}`, {
      signal,
    }),

  create: (payload: CreateProductInput) =>
    api.post<AdminProduct>("/products", payload),

  update: (id: string, payload: UpdateProductInput) =>
    api.patch<AdminProduct>(
      `/products/${encodeURIComponent(id)}`,
      payload
    ),

  remove: (id: string) =>
    api.delete<AdminProduct>(`/products/${encodeURIComponent(id)}`),

  getImages: (productId: string, signal?: AbortSignal) =>
    api.get<ProductImage[]>(
      `/products/${encodeURIComponent(productId)}/images`,
      { signal }
    ),

  createImage: (productId: string, payload: CreateProductImageInput) =>
    api.post<ProductImage>(
      `/products/${encodeURIComponent(productId)}/images`,
      payload
    ),

  updateImage: (
    productId: string,
    imageId: string,
    payload: UpdateProductImageInput
  ) =>
    api.patch<ProductImage>(
      `/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
      payload
    ),

  removeImage: (productId: string, imageId: string) =>
    api.delete<ProductImage>(
      `/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`
    ),

  getAdminVariants: (productId: string, signal?: AbortSignal) =>
    api.get<AdminProductVariant[]>(
      `/products/${encodeURIComponent(productId)}/variants/admin`,
      { signal }
    ),

  createVariant: (productId: string, payload: CreateProductVariantInput) =>
    api.post<AdminProductVariant>(
      `/products/${encodeURIComponent(productId)}/variants`,
      payload
    ),

  updateVariant: (
    productId: string,
    variantId: string,
    payload: UpdateProductVariantInput
  ) =>
    api.patch<AdminProductVariant>(
      `/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
      payload
    ),

  removeVariant: (productId: string, variantId: string) =>
    api.delete<AdminProductVariant>(
      `/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`
    ),
};
