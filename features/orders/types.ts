export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentMethod =
  | "YAPE"
  | "PLIN"
  | "CASH"
  | "BANK_TRANSFER"
  | "POS";

export type DeliveryType = "STORE_PICKUP" | "DELIVERY";

export interface OrderItem {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  productSlug: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface StaffOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryType: DeliveryType;
  deliveryZone: string | null;
  shippingCost: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  totalAmount: number;
  items: OrderItem[];
  confirmedById: string | null;
  cashRegisterId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrdersQueryParams {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  paymentMethod?: PaymentMethod;
  deliveryType?: DeliveryType;
  customerPhone?: string;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  YAPE: "Yape",
  PLIN: "Plin",
  CASH: "Efectivo",
  BANK_TRANSFER: "Transferencia",
  POS: "POS / Tarjeta",
};

export const DELIVERY_TYPE_LABELS: Record<DeliveryType, string> = {
  STORE_PICKUP: "Recojo en tienda",
  DELIVERY: "Delivery",
};
