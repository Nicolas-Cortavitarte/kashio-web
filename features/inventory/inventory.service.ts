import { api } from "@/lib/api/client";
import type { PaginatedResponse } from "@/lib/api/types";
import type {
  CreateInventoryMovementInput,
  InventoryMovement,
  InventoryMovementQueryParams,
  LowStockQueryParams,
  LowStockVariant,
  VariantOption,
} from "./types";

interface PublicProductListItem {
  id: string;
  name: string;
}

interface PublicVariantItem {
  id: string;
  productId: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
}

export const inventoryService = {
  getMovements: (
    params?: InventoryMovementQueryParams,
    signal?: AbortSignal
  ) =>
    api.get<PaginatedResponse<InventoryMovement>>("/inventory/movements", {
      query: params
        ? {
            page: params.page,
            limit: params.limit,
            variantId: params.variantId,
            orderId: params.orderId,
            type: params.type,
          }
        : undefined,
      signal,
    }),

  getLowStock: (params?: LowStockQueryParams, signal?: AbortSignal) =>
    api.get<PaginatedResponse<LowStockVariant>>("/inventory/low-stock", {
      query: params
        ? {
            page: params.page,
            limit: params.limit,
          }
        : undefined,
      signal,
    }),

  createMovement: (payload: CreateInventoryMovementInput) =>
    api.post<InventoryMovement>("/inventory/movements", payload),

  getCatalogVariantOptions: async (
    isAdmin: boolean,
    signal?: AbortSignal
  ): Promise<VariantOption[]> => {
    const productsPath = isAdmin ? "/products/admin" : "/products";
    const productsResponse = await api.get<
      PaginatedResponse<PublicProductListItem>
    >(productsPath, {
      query: { page: 1, limit: 50 },
      signal,
    });

    const variantsPathSuffix = isAdmin ? "/variants/admin" : "/variants";
    const variantGroups = await Promise.all(
      productsResponse.data.map(async (product) => {
        try {
          const variants = await api.get<PublicVariantItem[]>(
            `/products/${encodeURIComponent(product.id)}${variantsPathSuffix}`,
            { signal }
          );
          return variants.map((variant) => ({
            id: variant.id,
            productId: product.id,
            productName: product.name,
            sku: variant.sku,
            size: variant.size,
            color: variant.color,
            stock: variant.stock,
          }));
        } catch {
          return [] as VariantOption[];
        }
      })
    );

    return variantGroups
      .flat()
      .sort((a, b) =>
        `${a.productName} ${a.size} ${a.color}`.localeCompare(
          `${b.productName} ${b.size} ${b.color}`,
          "es"
        )
      );
  },
};
