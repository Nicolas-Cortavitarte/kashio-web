export interface AdminProduct {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  basePrice: number;
  costPrice: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  categorySlug?: string;
  isActive?: boolean;
}

export interface CreateProductInput {
  categoryId: string;
  name: string;
  slug?: string;
  description?: string;
  basePrice: number;
  costPrice: number;
  isActive?: boolean;
}

export interface UpdateProductInput {
  categoryId?: string;
  name?: string;
  slug?: string;
  description?: string;
  basePrice?: number;
  costPrice?: number;
  isActive?: boolean;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface CreateProductImageInput {
  url: string;
  isPrimary?: boolean;
  sortOrder?: number;
}

export interface UpdateProductImageInput {
  url?: string;
  isPrimary?: boolean;
  sortOrder?: number;
}

export interface AdminProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  minStock: number;
  priceOverride: number | null;
  effectivePrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductVariantInput {
  sku: string;
  size: string;
  color: string;
  initialStock?: number;
  minStock?: number;
  priceOverride?: number | null;
}

export interface UpdateProductVariantInput {
  sku?: string;
  size?: string;
  color?: string;
  minStock?: number;
  priceOverride?: number | null;
}
