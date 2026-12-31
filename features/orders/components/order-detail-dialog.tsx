"use client";

import { useEffect } from "react";
import { formatPen } from "@/lib/format/currency";
import { formatDateTime } from "@/lib/format/date";
import {
  DELIVERY_TYPE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type StaffOrder,
} from "../types";
import { buildStaffOrderWhatsAppUrl } from "../utils/whatsapp";

export type OrderActionType = "confirm" | "deliver" | "cancel";

interface OrderDetailDialogProps {
  order: StaffOrder;
  isCashOpen: boolean;
  isActionOpen: boolean;
  onClose: () => void;
  onRequestAction: (order: StaffOrder, action: OrderActionType) => void;
}

export function OrderDetailDialog({
  order,
  isCashOpen,
  isActionOpen,
  onClose,
  onRequestAction,
}: OrderDetailDialogProps) {
  useEffect(() => {
    if (isActionOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActionOpen, onClose]);

  const itemsSubtotal = order.items.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );

  const canConfirm = order.status === "PENDING";
  const canDeliver = order.status === "CONFIRMED";
  const canCancel = order.status === "PENDING" || order.status === "CONFIRMED";
  const whatsappUrl =
    typeof window !== "undefined"
      ? buildStaffOrderWhatsAppUrl({
          order,
          customerPhone: order.customerPhone,
          origin: window.location.origin,
        })
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-title"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 my-auto w-full max-w-2xl border border-border bg-surface p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-3">
              <p className="font-mono text-xs font-medium text-foreground">
                {order.orderCode}
              </p>
              <span
                className={`font-mono text-[11px] uppercase tracking-[0.1em] ${
                  order.status === "PENDING"
                    ? "text-accent"
                    : order.status === "CANCELLED"
                      ? "text-muted-foreground"
                      : "text-foreground"
                }`}
              >
                {ORDER_STATUS_LABELS[order.status]}
              </span>
            </div>
            <h2
              id="order-detail-title"
              className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground"
            >
              {order.customerName}
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
              {formatDateTime(order.createdAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-sm p-1 text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="mt-5 space-y-6">
          <dl className="grid grid-cols-1 gap-4 border-b border-border pb-5 text-sm sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Teléfono
              </dt>
              <dd className="mt-1 font-mono text-xs tabular-nums text-foreground">
                {order.customerPhone}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Medio de pago
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Entrega
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {DELIVERY_TYPE_LABELS[order.deliveryType]}
                {order.deliveryZone ? ` — ${order.deliveryZone}` : ""}
              </dd>
            </div>
          </dl>

          <div>
            <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Productos
            </h3>
            <div className="overflow-x-auto border-y border-border">
              <table className="w-full min-w-[440px] border-collapse text-left">
                <tbody className="divide-y divide-border">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4">
                        <p className="text-sm font-medium text-foreground">
                          {item.productName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.size} · {item.color} ·{" "}
                          <span className="font-mono text-[11px]">
                            {item.sku}
                          </span>
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs tabular-nums text-muted-foreground">
                        {item.quantity} × {formatPen(item.unitPrice)}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 text-right font-mono text-sm tabular-nums text-foreground">
                        {formatPen(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <dt>Subtotal</dt>
                <dd className="font-mono text-xs tabular-nums">
                  {formatPen(itemsSubtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <dt>Envío</dt>
                <dd className="font-mono text-xs tabular-nums">
                  {order.shippingCost === 0
                    ? "Gratis"
                    : formatPen(order.shippingCost)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2 font-medium text-foreground">
                <dt>Total</dt>
                <dd className="font-mono text-base tabular-nums">
                  {formatPen(order.totalAmount)}
                </dd>
              </div>
            </dl>
          </div>

          {canConfirm && !isCashOpen && (
            <p className="border-l-2 border-accent bg-accent-soft/60 px-3.5 py-2.5 text-xs text-foreground">
              Debes abrir la caja antes de poder confirmar este pedido.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center gap-3">
              {canCancel && (
                <button
                  type="button"
                  onClick={() => onRequestAction(order, "cancel")}
                  className="h-10 rounded-sm border border-border-strong bg-surface px-4 text-sm font-medium text-muted-foreground transition hover:border-accent hover:text-accent"
                >
                  Cancelar pedido
                </button>
              )}
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-sm border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition hover:border-foreground"
                >
                  <span>WhatsApp</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>

            <div className="flex items-center gap-3">
              {canConfirm && (
                <button
                  type="button"
                  disabled={!isCashOpen}
                  onClick={() => onRequestAction(order, "confirm")}
                  className="h-10 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Confirmar pedido
                </button>
              )}
              {canDeliver && (
                <button
                  type="button"
                  onClick={() => onRequestAction(order, "deliver")}
                  className="h-10 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90"
                >
                  Marcar entregado
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
