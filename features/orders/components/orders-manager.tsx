"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { cashRegistersService } from "@/features/cash-registers/cash-registers.service";
import { ConfirmActionDialog } from "@/features/products/components/confirm-action-dialog";
import { isApiError } from "@/lib/api/client";
import type { PaginationMeta } from "@/lib/api/types";
import { formatPen } from "@/lib/format/currency";
import { formatDateTime } from "@/lib/format/date";
import { ordersService } from "../orders.service";
import {
  DELIVERY_TYPE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type DeliveryType,
  type OrderStatus,
  type PaymentMethod,
  type StaffOrder,
} from "../types";
import {
  OrderDetailDialog,
  type OrderActionType,
} from "./order-detail-dialog";

type LoadState = "loading" | "error" | "ready";

const PAGE_LIMIT = 15;

interface PendingAction {
  order: StaffOrder;
  action: OrderActionType;
}

function OrdersSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando pedidos"
      className="border-y border-border bg-surface"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex h-16 items-center justify-between border-b border-border px-4 last:border-b-0 sm:px-5"
        >
          <div className="space-y-2">
            <div className="h-4 w-40 animate-pulse rounded-sm bg-surface-muted" />
            <div className="h-3 w-28 animate-pulse rounded-sm bg-surface-muted" />
          </div>
          <div className="h-4 w-24 animate-pulse rounded-sm bg-surface-muted" />
        </div>
      ))}
      <span className="sr-only">Cargando pedidos...</span>
    </div>
  );
}

function getActionCopy(order: StaffOrder, action: OrderActionType) {
  if (action === "confirm") {
    return {
      eyebrow: "Confirmar venta",
      title: `¿Confirmar el pedido ${order.orderCode}?`,
      description:
        "Se registrará en la caja actual y se descontará el stock de las prendas incluidas.",
      confirmLabel: "Confirmar pedido",
      loadingLabel: "Confirmando...",
      successMessage: `Pedido ${order.orderCode} confirmado.`,
    };
  }
  if (action === "deliver") {
    return {
      eyebrow: "Entrega completada",
      title: `¿Marcar ${order.orderCode} como entregado?`,
      description:
        "Usa esta acción cuando el cliente haya recogido o recibido su pedido.",
      confirmLabel: "Marcar entregado",
      loadingLabel: "Actualizando...",
      successMessage: `Pedido ${order.orderCode} marcado como entregado.`,
    };
  }
  return {
    eyebrow: "Cancelar pedido",
    title: `¿Cancelar el pedido ${order.orderCode}?`,
    description:
      order.status === "CONFIRMED"
        ? "El pedido quedará anulado y el stock descontado se restaurará automáticamente."
        : "El pedido quedará anulado y ya no podrá confirmarse.",
    confirmLabel: "Cancelar pedido",
    loadingLabel: "Cancelando...",
    successMessage: `Pedido ${order.orderCode} cancelado.`,
  };
}

export function OrdersManager() {
  const { clearSession } = useAuth();

  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });
  const [isCashOpen, setIsCashOpen] = useState<boolean>(true);
  const [cashChecked, setCashChecked] = useState(false);

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<OrderStatus | "">("");
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | "">("");
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryType | "">("");
  const [phoneInput, setPhoneInput] = useState("");
  const [debouncedPhone, setDebouncedPhone] = useState("");
  const [page, setPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState<StaffOrder | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedPhone(phoneInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [phoneInput]);

  useEffect(() => {
    const controller = new AbortController();

    async function checkCash() {
      try {
        const current = await cashRegistersService.getCurrent(
          controller.signal
        );
        if (controller.signal.aborted) return;
        setIsCashOpen(Boolean(current && current.status === "OPEN"));
        setCashChecked(true);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error) && error.status === 404) {
          setIsCashOpen(false);
          setCashChecked(true);
        }
      }
    }

    void checkCash();
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      try {
        const response = await ordersService.getAll(
          {
            page,
            limit: PAGE_LIMIT,
            status: statusFilter || undefined,
            paymentMethod: paymentFilter || undefined,
            deliveryType: deliveryFilter || undefined,
            customerPhone: debouncedPhone || undefined,
          },
          controller.signal
        );
        if (controller.signal.aborted) return;
        setOrders(response.data);
        setMeta(response.meta);
        setLoadState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error) && error.isUnauthorized) {
          clearSession();
          return;
        }
        setLoadError(
          error instanceof Error
            ? error.message
            : "No pudimos cargar los pedidos."
        );
        setLoadState("error");
      }
    }

    void loadOrders();
    return () => controller.abort();
  }, [
    page,
    statusFilter,
    paymentFilter,
    deliveryFilter,
    debouncedPhone,
    reloadKey,
    clearSession,
  ]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const hasActiveFilters = Boolean(
    statusFilter || paymentFilter || deliveryFilter || debouncedPhone
  );

  function clearFilters() {
    setLoadState("loading");
    setStatusFilter("");
    setPaymentFilter("");
    setDeliveryFilter("");
    setPhoneInput("");
    setDebouncedPhone("");
    setPage(1);
  }

  async function executePendingAction() {
    if (!pendingAction) return;
    const { order, action } = pendingAction;

    if (action === "confirm") {
      await ordersService.confirm(order.id);
    } else if (action === "deliver") {
      await ordersService.deliver(order.id);
    } else {
      await ordersService.cancel(order.id);
    }

    const copy = getActionCopy(order, action);
    setPendingAction(null);
    setSelectedOrder(null);
    setFeedback(copy.successMessage);
    setLoadState("loading");
    setReloadKey((prev) => prev + 1);
  }

  const actionCopy = pendingAction
    ? getActionCopy(pendingAction.order, pendingAction.action)
    : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Operación
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Pedidos
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Confirma pagos, coordina entregas y gestiona anulaciones.
          </p>
        </div>
      </header>

      {cashChecked && !isCashOpen && (
        <div className="flex flex-col justify-between gap-3 border border-l-2 border-border border-l-accent bg-surface px-4 py-3.5 sm:flex-row sm:items-center">
          <p className="text-sm text-foreground">
            La caja está cerrada. Abre un turno para poder confirmar pedidos.
          </p>
          <Link
            href="/admin/cash-registers"
            className="w-fit shrink-0 text-xs font-medium text-accent underline underline-offset-4"
          >
            Ir a Caja →
          </Link>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between border border-l-2 border-border border-l-accent bg-surface px-4 py-3 text-sm text-foreground"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <input
            type="search"
            inputMode="tel"
            aria-label="Buscar por teléfono"
            placeholder="Teléfono del cliente..."
            value={phoneInput}
            onChange={(event) => setPhoneInput(event.target.value)}
            className="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground lg:w-48"
          />

          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(event) => {
              setLoadState("loading");
              setStatusFilter(event.target.value as OrderStatus | "");
              setPage(1);
            }}
            className="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
          >
            <option value="">Todos los estados</option>
            <option value="PENDING">Pendientes</option>
            <option value="CONFIRMED">Confirmados</option>
            <option value="DELIVERED">Entregados</option>
            <option value="CANCELLED">Cancelados</option>
          </select>

          <select
            aria-label="Filtrar por medio de pago"
            value={paymentFilter}
            onChange={(event) => {
              setLoadState("loading");
              setPaymentFilter(event.target.value as PaymentMethod | "");
              setPage(1);
            }}
            className="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
          >
            <option value="">Todos los pagos</option>
            <option value="YAPE">Yape</option>
            <option value="PLIN">Plin</option>
            <option value="CASH">Efectivo</option>
            <option value="BANK_TRANSFER">Transferencia</option>
            <option value="POS">POS / Tarjeta</option>
          </select>

          <select
            aria-label="Filtrar por tipo de entrega"
            value={deliveryFilter}
            onChange={(event) => {
              setLoadState("loading");
              setDeliveryFilter(event.target.value as DeliveryType | "");
              setPage(1);
            }}
            className="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
          >
            <option value="">Toda entrega</option>
            <option value="STORE_PICKUP">Recojo en tienda</option>
            <option value="DELIVERY">Delivery</option>
          </select>
        </div>

        {loadState === "ready" && (
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
            {meta.total} {meta.total === 1 ? "pedido" : "pedidos"}
          </p>
        )}
      </div>

      {loadState === "loading" && <OrdersSkeleton />}

      {loadState === "error" && (
        <div role="alert" className="border border-border bg-surface p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
            Error de carga
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {loadError ?? "No pudimos cargar los pedidos."}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoadState("loading");
              setReloadKey((prev) => prev + 1);
            }}
            className="mt-4 h-9 rounded-sm bg-foreground px-4 text-sm font-medium text-background"
          >
            Reintentar
          </button>
        </div>
      )}

      {loadState === "ready" && orders.length === 0 && (
        <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-foreground">
            {hasActiveFilters
              ? "No hay pedidos con esos filtros"
              : "Aún no hay pedidos"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Prueba cambiando los filtros o el número de teléfono."
              : "Cuando los clientes realicen compras desde la tienda aparecerán aquí."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 text-xs font-medium text-foreground underline underline-offset-4"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      )}

      {loadState === "ready" && orders.length > 0 && (
        <>
          <div className="overflow-x-auto border-y border-border bg-surface">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border">
                  <th
                    scope="col"
                    className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                  >
                    Código
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Cliente
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Entrega / Pago
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Total
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Estado
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                  >
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-surface-muted/45"
                  >
                    <td className="px-4 py-3.5 sm:px-5">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="font-mono text-xs font-medium text-foreground underline-offset-4 hover:underline"
                      >
                        {order.orderCode}
                      </button>
                      <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-sm font-medium text-foreground">
                        {order.customerName}
                      </p>
                      <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                        {order.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs text-foreground">
                        {DELIVERY_TYPE_LABELS[order.deliveryType]}
                        {order.deliveryZone ? ` · ${order.deliveryZone}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-sm font-medium tabular-nums text-foreground">
                      {formatPen(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-mono text-[11px] uppercase tracking-[0.08em] ${
                          order.status === "PENDING"
                            ? "text-accent"
                            : order.status === "CANCELLED"
                              ? "text-muted-foreground/70"
                              : "text-foreground"
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right sm:px-5">
                      <div className="inline-flex items-center gap-3.5">
                        {order.status === "PENDING" && (
                          <button
                            type="button"
                            disabled={!isCashOpen}
                            onClick={() =>
                              setPendingAction({ order, action: "confirm" })
                            }
                            className="text-xs font-medium text-foreground underline-offset-4 transition hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Confirmar
                          </button>
                        )}
                        {order.status === "CONFIRMED" && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({ order, action: "deliver" })
                            }
                            className="text-xs font-medium text-foreground underline-offset-4 transition hover:underline"
                          >
                            Entregar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
                        >
                          Detalle
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
                Página {meta.page} de {meta.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => {
                    setLoadState("loading");
                    setPage((prev) => Math.max(1, prev - 1));
                  }}
                  className="h-9 rounded-sm border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => {
                    setLoadState("loading");
                    setPage((prev) => Math.min(meta.totalPages, prev + 1));
                  }}
                  className="h-9 rounded-sm border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedOrder && (
        <OrderDetailDialog
          key={selectedOrder.id}
          order={selectedOrder}
          isCashOpen={isCashOpen}
          isActionOpen={Boolean(pendingAction)}
          onClose={() => setSelectedOrder(null)}
          onRequestAction={(order, action) =>
            setPendingAction({ order, action })
          }
        />
      )}

      {pendingAction && actionCopy && (
        <ConfirmActionDialog
          key={`${pendingAction.order.id}-${pendingAction.action}`}
          eyebrow={actionCopy.eyebrow}
          title={actionCopy.title}
          description={actionCopy.description}
          confirmLabel={actionCopy.confirmLabel}
          loadingLabel={actionCopy.loadingLabel}
          onConfirm={executePendingAction}
          onClose={() => setPendingAction(null)}
          onUnauthorized={clearSession}
        />
      )}
    </div>
  );
}
