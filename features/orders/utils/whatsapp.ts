import {
  DELIVERY_TYPE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type DeliveryType,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
} from "@/features/orders/types";
import { formatPen } from "@/lib/format/currency";
import { normalizePeruPhone } from "@/lib/validation/fields";

interface WhatsAppOrderData {
  orderCode: string;
  customerName: string;
  deliveryType: DeliveryType;
  deliveryZone: string | null;
  shippingCost: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  totalAmount: number;
  items: OrderItem[];
}

function buildItemsSummary(items: OrderItem[]): string {
  return items
    .map(
      (item) =>
        `• ${item.quantity}x ${item.productName} (${item.size} / ${item.color}) - ${formatPen(item.lineTotal)}`
    )
    .join("\n");
}

function buildTrackingUrl(
  origin: string,
  orderCode: string,
  phone: string
): string {
  const cleanPhone = normalizePeruPhone(phone);
  return `${origin}/track?code=${encodeURIComponent(orderCode)}&phone=${encodeURIComponent(cleanPhone)}`;
}

function buildWaMeUrl(phone: string, message: string): string {
  const cleanPhone = normalizePeruPhone(phone);
  return `https://wa.me/51${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerOrderWhatsAppUrl(params: {
  order: WhatsAppOrderData;
  customerPhone: string;
  origin: string;
}): string {
  const { order, customerPhone, origin } = params;
  const deliveryLine = order.deliveryZone
    ? `${DELIVERY_TYPE_LABELS[order.deliveryType]} (${order.deliveryZone})`
    : DELIVERY_TYPE_LABELS[order.deliveryType];
  const shippingLine =
    order.shippingCost === 0 ? "Gratis" : formatPen(order.shippingCost);
  const trackingUrl = buildTrackingUrl(origin, order.orderCode, customerPhone);

  const lines = [
    `*Pedido Kashio — ${order.orderCode}*`,
    `Estado: ${ORDER_STATUS_LABELS[order.status]}`,
    `Cliente: ${order.customerName}`,
    "",
    "*Detalle:*",
    buildItemsSummary(order.items),
    "",
    `Entrega: ${deliveryLine}`,
    `Pago: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`,
    `Envío: ${shippingLine}`,
    `*Total: ${formatPen(order.totalAmount)}*`,
    "",
    `Seguimiento: ${trackingUrl}`,
  ];

  return buildWaMeUrl(customerPhone, lines.join("\n"));
}

export function buildStaffOrderWhatsAppUrl(params: {
  order: WhatsAppOrderData;
  customerPhone: string;
  origin: string;
}): string {
  const { order, customerPhone, origin } = params;
  const trackingUrl = buildTrackingUrl(origin, order.orderCode, customerPhone);

  const statusNote: Record<OrderStatus, string> = {
    PENDING:
      "Recibimos tu pedido y estamos verificando los datos para confirmarlo.",
    CONFIRMED: "Tu pedido ya fue confirmado y lo estamos preparando.",
    DELIVERED: "Tu pedido fue entregado. ¡Gracias por comprar en Kashio!",
    CANCELLED:
      "Tu pedido fue cancelado. Si tienes alguna consulta, respóndenos por este medio.",
  };

  const lines = [
    `Hola ${order.customerName}, te escribimos de *Kashio*.`,
    statusNote[order.status],
    "",
    `Código de pedido: *${order.orderCode}*`,
    `Total: *${formatPen(order.totalAmount)}*`,
    `Medio de pago: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`,
    "",
    `Sigue el estado de tu pedido aquí: ${trackingUrl}`,
  ];

  return buildWaMeUrl(customerPhone, lines.join("\n"));
}
