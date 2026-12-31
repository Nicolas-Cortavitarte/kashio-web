"use client";

import { useState } from "react";
import {
  DELIVERY_TYPE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type OrderStatus,
} from "@/features/orders/types";
import { buildCustomerOrderWhatsAppUrl } from "@/features/orders/utils/whatsapp";
import { formatPen } from "@/lib/format/currency";
import { formatDateTime } from "@/lib/format/date";
import type { PublicOrder } from "../types";

const ORDER_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "Recibido" },
  { status: "CONFIRMED", label: "Confirmado" },
  { status: "DELIVERED", label: "Entregado" },
];

function getStepIndex(status: OrderStatus): number {
  return ORDER_STEPS.findIndex((step) => step.status === status);
}

export function PublicOrderSummary({
  order,
  customerPhone,
}: {
  order: PublicOrder;
  customerPhone?: string;
}) {
  const [copied, setCopied] = useState(false);

  const itemsSubtotal = order.items.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );
  const currentStep = getStepIndex(order.status);
  const isCancelled = order.status === "CANCELLED";
  const whatsappUrl =
    customerPhone && typeof window !== "undefined"
      ? buildCustomerOrderWhatsAppUrl({
          order,
          customerPhone,
          origin: window.location.origin,
        })
      : null;

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(order.orderCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-8 border border-border bg-surface p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Código de seguimiento
          </p>
          <div className="mt-1.5 flex items-center gap-3">
            <p className="font-mono text-2xl font-semibold tracking-tight text-foreground">
              {order.orderCode}
            </p>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="rounded-sm border border-border-strong px-2.5 py-1 text-[11px] font-medium text-foreground transition hover:border-foreground"
            >
              {copied ? "Copiado" : "Copiar"}
            </button>
          </div>
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">
            Registrado el {formatDateTime(order.createdAt)}
          </p>
        </div>

        <span
          className={`w-fit font-mono text-xs font-medium uppercase tracking-[0.14em] ${
            order.status === "CANCELLED"
              ? "text-accent"
              : order.status === "PENDING"
                ? "text-accent"
                : "text-foreground"
          }`}
        >
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      {isCancelled ? (
        <div className="border-l-2 border-accent bg-accent-soft/50 px-4 py-3 text-sm text-foreground">
          Este pedido fue cancelado. Si realizaste un pago o necesitas ayuda,
          escríbenos indicando tu código{" "}
          <span className="font-mono">{order.orderCode}</span>.
        </div>
      ) : (
        <ol
          aria-label="Estado del pedido"
          className="grid grid-cols-3 gap-2 border-b border-border pb-6"
        >
          {ORDER_STEPS.map((step, index) => {
            const isCompleted = index <= currentStep;
            return (
              <li key={step.status} className="space-y-2">
                <div
                  className={`h-[3px] w-full ${
                    isCompleted ? "bg-foreground" : "bg-border"
                  }`}
                />
                <p
                  className={`font-mono text-[11px] uppercase tracking-[0.1em] ${
                    isCompleted
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.label}
                </p>
              </li>
            );
          })}
        </ol>
      )}

      <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Cliente
          </dt>
          <dd className="mt-1 text-foreground">{order.customerName}</dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Entrega
          </dt>
          <dd className="mt-1 text-foreground">
            {DELIVERY_TYPE_LABELS[order.deliveryType]}
            {order.deliveryZone ? ` — ${order.deliveryZone}` : ""}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Medio de pago
          </dt>
          <dd className="mt-1 text-foreground">
            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
          </dd>
        </div>
      </dl>

      <div>
        <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Detalle
        </h3>
        <ul className="divide-y divide-border border-y border-border">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-4 py-3.5 text-sm"
            >
              <div>
                <p className="font-medium text-foreground">
                  {item.productName}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.size} · {item.color} · Cantidad: {item.quantity}
                </p>
              </div>
              <p className="whitespace-nowrap font-mono text-sm tabular-nums text-foreground">
                {formatPen(item.lineTotal)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-2 text-sm">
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
          <div className="flex items-center justify-between border-t border-border pt-3 text-base font-medium text-foreground">
            <dt>Total</dt>
            <dd className="font-mono tabular-nums">
              {formatPen(order.totalAmount)}
            </dd>
          </div>
        </dl>

        {whatsappUrl && (
          <div className="mt-6 border-t border-border pt-5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-border-strong bg-surface px-4 text-xs font-medium text-foreground transition hover:border-foreground sm:w-fit"
            >
              <span>Enviar resumen y código por WhatsApp</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
