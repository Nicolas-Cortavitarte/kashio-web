import type {
  DeliveryType,
  OrderItem,
  OrderStatus,
  PaymentMethod,
} from "@/features/orders/types";
import type { ProductImage } from "@/features/products/types";

export interface PublicProduct {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  basePrice: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProductWithImage extends PublicProduct {
  primaryImageUrl: string | null;
  variants: PublicProductVariant[];
}

export interface PublicProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  priceOverride: number | null;
  effectivePrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  categorySlug?: string;
}

export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  imageUrl: string | null;
  size: string;
  color: string;
  unitPrice: number;
  maxStock: number;
  quantity: number;
}

export interface CreateOrderItemInput {
  variantId: string;
  quantity: number;
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  deliveryType: DeliveryType;
  deliveryZone?: string;
  paymentMethod: PaymentMethod;
  items: CreateOrderItemInput[];
}

export interface PublicOrder {
  orderCode: string;
  customerName: string;
  deliveryType: DeliveryType;
  deliveryZone: string | null;
  shippingCost: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductGalleryData {
  product: PublicProduct;
  images: ProductImage[];
  variants: PublicProductVariant[];
}
