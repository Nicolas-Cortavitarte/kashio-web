export type InventoryMovementType = "IN" | "OUT" | "ADJUSTMENT";

export interface InventoryMovement {
  id: string;
  variantId: string;
  orderId: string | null;
  userId: string;
  type: InventoryMovementType;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  reason: string;
  createdAt: string;
}

export interface LowStockVariant {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  minStock: number;
}

export interface InventoryMovementQueryParams {
  page?: number;
  limit?: number;
  variantId?: string;
  orderId?: string;
  type?: InventoryMovementType;
}

export interface LowStockQueryParams {
  page?: number;
  limit?: number;
}

export interface CreateInventoryMovementInput {
  variantId: string;
  type: InventoryMovementType;
  quantity: number;
  reason: string;
}

export interface VariantOption {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
}

export const MOVEMENT_TYPE_LABELS: Record<InventoryMovementType, string> = {
  IN: "Entrada",
  OUT: "Salida",
  ADJUSTMENT: "Ajuste",
};
