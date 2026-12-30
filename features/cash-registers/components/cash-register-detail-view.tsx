"use client";

import { formatPen } from "@/lib/format/currency";
import { formatDateTime } from "@/lib/format/date";
import { CASH_STATUS_LABELS, type CashRegisterDetail } from "../types";

export function CashRegisterDetailView({
  cashRegister,
}: {
  cashRegister: CashRegisterDetail;
}) {
  const { summary } = cashRegister;

  const paymentRows = [
    { label: "Yape", amount: summary.yapeSales },
    { label: "Plin", amount: summary.plinSales },
    { label: "Efectivo", amount: summary.cashSales },
    { label: "Transferencia bancaria", amount: summary.bankTransferSales },
    { label: "POS / Tarjeta", amount: summary.posSales },
  ];

  const hasDifference = summary.difference !== null;
  const isExact = hasDifference && Math.abs(summary.difference ?? 0) < 0.005;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 border border-border bg-surface sm:grid-cols-4">
        <div className="border-b border-r border-border p-4 sm:border-b-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Total vendido
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
            {formatPen(summary.totalSales)}
          </p>
        </div>

        <div className="border-b border-border p-4 sm:border-b-0 sm:border-r">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Pedidos
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
            {summary.ordersCount}
          </p>
        </div>

        <div className="border-r border-border p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Monto inicial
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
            {formatPen(cashRegister.openingAmount)}
          </p>
        </div>

        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Efectivo esperado
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
            {formatPen(summary.expectedCash)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Ventas por medio de pago
          </h3>
          <div className="border-y border-border bg-surface">
            <ul className="divide-y divide-border">
              {paymentRows.map((row) => (
                <li
                  key={row.label}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <span className="text-foreground">{row.label}</span>
                  <span className="font-mono text-sm tabular-nums text-foreground">
                    {formatPen(row.amount)}
                  </span>
                </li>
              ))}
              <li className="flex items-center justify-between bg-surface-muted/60 px-4 py-3 text-sm font-medium">
                <span className="text-foreground">Total del turno</span>
                <span className="font-mono text-sm tabular-nums text-foreground">
                  {formatPen(summary.totalSales)}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5">
          <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Datos de la caja
          </h3>
          <dl className="divide-y divide-border border-y border-border bg-surface text-sm">
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">Estado</dt>
              <dd
                className={`font-mono text-xs uppercase tracking-[0.08em] ${
                  cashRegister.status === "OPEN"
                    ? "text-accent"
                    : "text-foreground"
                }`}
              >
                {CASH_STATUS_LABELS[cashRegister.status]}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">Apertura</dt>
              <dd className="text-right text-xs tabular-nums text-foreground">
                {formatDateTime(cashRegister.openedAt)}
              </dd>
            </div>
            {cashRegister.closedAt && (
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-muted-foreground">Cierre</dt>
                <dd className="text-right text-xs tabular-nums text-foreground">
                  {formatDateTime(cashRegister.closedAt)}
                </dd>
              </div>
            )}
            {cashRegister.actualCash !== null && (
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-muted-foreground">Efectivo contado</dt>
                <dd className="font-mono text-xs tabular-nums text-foreground">
                  {formatPen(cashRegister.actualCash)}
                </dd>
              </div>
            )}
            {hasDifference && (
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-muted-foreground">Diferencia</dt>
                <dd
                  className={`font-mono text-xs font-medium tabular-nums ${
                    isExact ? "text-foreground" : "text-accent"
                  }`}
                >
                  {isExact
                    ? "Exacto (S/ 0.00)"
                    : formatPen(summary.difference ?? 0)}
                </dd>
              </div>
            )}
            {cashRegister.notes && (
              <div className="space-y-1 px-4 py-3">
                <dt className="text-muted-foreground">Notas</dt>
                <dd className="text-xs leading-relaxed text-foreground">
                  {cashRegister.notes}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </div>
  );
}
