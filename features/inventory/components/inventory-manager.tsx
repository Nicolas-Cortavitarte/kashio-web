"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { isApiError } from "@/lib/api/client";
import type { PaginationMeta } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format/date";
import { inventoryService } from "../inventory.service";
import {
  MOVEMENT_TYPE_LABELS,
  type InventoryMovement,
  type InventoryMovementType,
  type LowStockVariant,
  type VariantOption,
} from "../types";
import { MovementFormDialog } from "./movement-form-dialog";

type InventoryTab = "low-stock" | "movements";
type LoadState = "loading" | "error" | "ready";

const PAGE_LIMIT = 15;

function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Cargando inventario"
      className="border-y border-border bg-surface"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex h-14 items-center justify-between border-b border-border px-4 last:border-b-0 sm:px-5"
        >
          <div className="h-4 w-48 animate-pulse rounded-sm bg-surface-muted" />
          <div className="h-4 w-24 animate-pulse rounded-sm bg-surface-muted" />
        </div>
      ))}
      <span className="sr-only">Cargando inventario...</span>
    </div>
  );
}

function formatQuantityDisplay(
  type: InventoryMovementType,
  quantity: number
): string {
  if (type === "IN") return `+${quantity}`;
  if (type === "OUT") return `-${quantity}`;
  return `= ${quantity}`;
}

export function InventoryManager() {
  const { isAdmin, clearSession } = useAuth();

  const [activeTab, setActiveTab] = useState<InventoryTab>("low-stock");
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [lowStock, setLowStock] = useState<LowStockVariant[]>([]);
  const [lowStockMeta, setLowStockMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });
  const [lowStockPage, setLowStockPage] = useState(1);
  const [lowStockState, setLowStockState] = useState<LoadState>("loading");
  const [lowStockError, setLowStockError] = useState<string | null>(null);

  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [movementsMeta, setMovementsMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });
  const [movementsPage, setMovementsPage] = useState(1);
  const [movementsState, setMovementsState] = useState<LoadState>("loading");
  const [movementsError, setMovementsError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<InventoryMovementType | "">("");
  const [variantFilter, setVariantFilter] = useState("");

  const [variantOptions, setVariantOptions] = useState<VariantOption[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [preselectedVariant, setPreselectedVariant] =
    useState<VariantOption | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();

    async function loadVariantOptions() {
      try {
        const options = await inventoryService.getCatalogVariantOptions(
          isAdmin,
          controller.signal
        );
        if (controller.signal.aborted) return;
        setVariantOptions(options);
      } catch {
      }
    }

    void loadVariantOptions();
    return () => controller.abort();
  }, [isAdmin, reloadKey]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLowStock() {
      try {
        const response = await inventoryService.getLowStock(
          { page: lowStockPage, limit: PAGE_LIMIT },
          controller.signal
        );
        if (controller.signal.aborted) return;
        setLowStock(response.data);
        setLowStockMeta(response.meta);
        setLowStockState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error) && error.isUnauthorized) {
          clearSession();
          return;
        }
        setLowStockError(
          error instanceof Error
            ? error.message
            : "No pudimos cargar las alertas de stock."
        );
        setLowStockState("error");
      }
    }

    void loadLowStock();
    return () => controller.abort();
  }, [lowStockPage, reloadKey, clearSession]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMovements() {
      try {
        const response = await inventoryService.getMovements(
          {
            page: movementsPage,
            limit: PAGE_LIMIT,
            type: typeFilter || undefined,
            variantId: variantFilter || undefined,
          },
          controller.signal
        );
        if (controller.signal.aborted) return;
        setMovements(response.data);
        setMovementsMeta(response.meta);
        setMovementsState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error) && error.isUnauthorized) {
          clearSession();
          return;
        }
        setMovementsError(
          error instanceof Error
            ? error.message
            : "No pudimos cargar los movimientos."
        );
        setMovementsState("error");
      }
    }

    void loadMovements();
    return () => controller.abort();
  }, [movementsPage, typeFilter, variantFilter, reloadKey, clearSession]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const variantById = useMemo(() => {
    const map = new Map<string, VariantOption>();
    for (const option of variantOptions) {
      map.set(option.id, option);
    }
    return map;
  }, [variantOptions]);

  const groupedVariantOptions = useMemo(() => {
    const groups = new Map<string, VariantOption[]>();
    for (const option of variantOptions) {
      const list = groups.get(option.productName) ?? [];
      list.push(option);
      groups.set(option.productName, list);
    }
    return Array.from(groups.entries());
  }, [variantOptions]);

  function openNewMovement(variant?: VariantOption) {
    setPreselectedVariant(variant);
    setDialogOpen(true);
  }

  function handleMovementSaved(
    movement: InventoryMovement,
    variantLabel: string
  ) {
    setDialogOpen(false);
    setPreselectedVariant(undefined);
    setFeedback(
      `${MOVEMENT_TYPE_LABELS[movement.type]} registrada en ${variantLabel} (${movement.stockBefore} → ${movement.stockAfter}).`
    );
    setLowStockState("loading");
    setMovementsState("loading");
    setReloadKey((prev) => prev + 1);
  }

  function handleRetry() {
    setLowStockState("loading");
    setMovementsState("loading");
    setReloadKey((prev) => prev + 1);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Operación
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Inventario
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Revisa productos por agotar y el historial completo de entradas y
            salidas.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => openNewMovement()}
            className="inline-flex h-10 w-fit items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            Registrar movimiento
          </button>
        )}
      </header>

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

      <div
        role="tablist"
        aria-label="Vistas de inventario"
        className="flex gap-6 overflow-x-auto border-b border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "low-stock"}
          onClick={() => setActiveTab("low-stock")}
          className={`relative shrink-0 pb-3 text-sm font-medium transition ${
            activeTab === "low-stock"
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Stock bajo
          {lowStockState === "ready" && (
            <span
              className={`ml-2 font-mono text-xs tabular-nums ${
                lowStockMeta.total > 0 ? "text-accent" : "text-muted-foreground"
              }`}
            >
              {lowStockMeta.total}
            </span>
          )}
          {activeTab === "low-stock" && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
            />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "movements"}
          onClick={() => setActiveTab("movements")}
          className={`relative shrink-0 pb-3 text-sm font-medium transition ${
            activeTab === "movements"
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Movimientos
          {activeTab === "movements" && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
            />
          )}
        </button>
      </div>

      {activeTab === "low-stock" && (
        <div className="space-y-4">
          {lowStockState === "loading" && <TableSkeleton />}

          {lowStockState === "error" && (
            <div role="alert" className="border border-border bg-surface p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Error de carga
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {lowStockError ?? "No pudimos cargar las alertas."}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-4 h-9 rounded-sm bg-foreground px-4 text-sm font-medium text-background"
              >
                Reintentar
              </button>
            </div>
          )}

          {lowStockState === "ready" && lowStock.length === 0 && (
            <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
              <h2 className="text-base font-semibold text-foreground">
                Todo el stock está en orden
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
                No hay variantes por debajo de su nivel mínimo en este momento.
              </p>
            </div>
          )}

          {lowStockState === "ready" && lowStock.length > 0 && (
            <>
              <div className="overflow-x-auto border-y border-border bg-surface">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border">
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                      >
                        Producto
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Código
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Variante
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Actual
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Mínimo
                      </th>
                      {isAdmin && (
                        <th
                          scope="col"
                          className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                        >
                          Acción
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {lowStock.map((item) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-surface-muted/45"
                      >
                        <td className="px-4 py-3.5 text-sm font-medium text-foreground sm:px-5">
                          {isAdmin ? (
                            <Link
                              href={`/admin/products/${item.productId}`}
                              className="underline-offset-4 hover:underline"
                            >
                              {item.productName}
                            </Link>
                          ) : (
                            item.productName
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                          {item.sku}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-foreground">
                          {item.size} · {item.color}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-sm font-medium tabular-nums text-accent">
                          {item.stock}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                          {item.minStock}
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3.5 text-right sm:px-5">
                            <button
                              type="button"
                              onClick={() =>
                                openNewMovement({
                                  id: item.id,
                                  productId: item.productId,
                                  productName: item.productName,
                                  sku: item.sku,
                                  size: item.size,
                                  color: item.color,
                                  stock: item.stock,
                                })
                              }
                              className="text-xs font-medium text-foreground underline-offset-4 transition hover:underline"
                            >
                              Reponer
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {lowStockMeta.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
                    Página {lowStockMeta.page} de {lowStockMeta.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={lowStockMeta.page <= 1}
                      onClick={() => {
                        setLowStockState("loading");
                        setLowStockPage((prev) => Math.max(1, prev - 1));
                      }}
                      className="h-9 rounded-sm border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      disabled={lowStockMeta.page >= lowStockMeta.totalPages}
                      onClick={() => {
                        setLowStockState("loading");
                        setLowStockPage((prev) =>
                          Math.min(lowStockMeta.totalPages, prev + 1)
                        );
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
        </div>
      )}

      {activeTab === "movements" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <select
                aria-label="Filtrar por tipo de movimiento"
                value={typeFilter}
                onChange={(event) => {
                  setMovementsState("loading");
                  setTypeFilter(
                    event.target.value as InventoryMovementType | ""
                  );
                  setMovementsPage(1);
                }}
                className="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
              >
                <option value="">Todos los tipos</option>
                <option value="IN">Entradas</option>
                <option value="OUT">Salidas</option>
                <option value="ADJUSTMENT">Ajustes</option>
              </select>

              <select
                aria-label="Filtrar por variante"
                value={variantFilter}
                onChange={(event) => {
                  setMovementsState("loading");
                  setVariantFilter(event.target.value);
                  setMovementsPage(1);
                }}
                className="h-9 max-w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground sm:max-w-xs"
              >
                <option value="">Todas las variantes</option>
                {groupedVariantOptions.map(([productName, options]) => (
                  <optgroup key={productName} label={productName}>
                    {options.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.size} · {option.color} — {option.sku}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {movementsState === "ready" && (
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
                {movementsMeta.total}{" "}
                {movementsMeta.total === 1 ? "movimiento" : "movimientos"}
              </p>
            )}
          </div>

          {movementsState === "loading" && <TableSkeleton rows={6} />}

          {movementsState === "error" && (
            <div role="alert" className="border border-border bg-surface p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Error de carga
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {movementsError ?? "No pudimos cargar el historial."}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-4 h-9 rounded-sm bg-foreground px-4 text-sm font-medium text-background"
              >
                Reintentar
              </button>
            </div>
          )}

          {movementsState === "ready" && movements.length === 0 && (
            <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
              <h2 className="text-base font-semibold text-foreground">
                Sin movimientos registrados
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
                {typeFilter || variantFilter
                  ? "No hay movimientos que coincidan con esos filtros."
                  : "Cada entrada, salida, ajuste o pedido confirmado aparecerá aquí."}
              </p>
              {(typeFilter || variantFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setMovementsState("loading");
                    setTypeFilter("");
                    setVariantFilter("");
                    setMovementsPage(1);
                  }}
                  className="mt-4 text-xs font-medium text-foreground underline underline-offset-4"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          )}

          {movementsState === "ready" && movements.length > 0 && (
            <>
              <div className="overflow-x-auto border-y border-border bg-surface">
                <table className="w-full min-w-[740px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border">
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                      >
                        Fecha
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Producto / Variante
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Tipo
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Cantidad
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Stock
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                      >
                        Motivo
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {movements.map((movement) => {
                      const variant = variantById.get(movement.variantId);
                      return (
                        <tr
                          key={movement.id}
                          className="transition hover:bg-surface-muted/45"
                        >
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-muted-foreground sm:px-5">
                            {formatDateTime(movement.createdAt)}
                          </td>
                          <td className="px-4 py-3.5">
                            {variant ? (
                              <>
                                <p className="text-sm font-medium text-foreground">
                                  {variant.productName}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {variant.size} · {variant.color} ·{" "}
                                  <span className="font-mono text-[11px]">
                                    {variant.sku}
                                  </span>
                                </p>
                              </>
                            ) : (
                              <span className="font-mono text-xs text-muted-foreground">
                                Ref. {movement.variantId.slice(0, 8)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`font-mono text-[11px] uppercase tracking-[0.08em] ${
                                movement.type === "OUT"
                                  ? "text-accent"
                                  : "text-foreground"
                              }`}
                            >
                              {MOVEMENT_TYPE_LABELS[movement.type]}
                            </span>
                          </td>
                          <td
                            className={`px-4 py-3.5 text-right font-mono text-sm font-medium tabular-nums ${
                              movement.type === "OUT"
                                ? "text-accent"
                                : "text-foreground"
                            }`}
                          >
                            {formatQuantityDisplay(
                              movement.type,
                              movement.quantity
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                            {movement.stockBefore} →{" "}
                            <span className="text-foreground">
                              {movement.stockAfter}
                            </span>
                          </td>
                          <td className="max-w-xs px-4 py-3.5 text-xs text-muted-foreground sm:px-5">
                            <p className="truncate">{movement.reason}</p>
                            {movement.orderId && (
                              <span className="mt-0.5 inline-block font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground/80">
                                Asociado a pedido
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {movementsMeta.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
                    Página {movementsMeta.page} de {movementsMeta.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={movementsMeta.page <= 1}
                      onClick={() => {
                        setMovementsState("loading");
                        setMovementsPage((prev) => Math.max(1, prev - 1));
                      }}
                      className="h-9 rounded-sm border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      disabled={movementsMeta.page >= movementsMeta.totalPages}
                      onClick={() => {
                        setMovementsState("loading");
                        setMovementsPage((prev) =>
                          Math.min(movementsMeta.totalPages, prev + 1)
                        );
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
        </div>
      )}

      {dialogOpen && isAdmin && (
        <MovementFormDialog
          key={preselectedVariant?.id ?? "new-movement"}
          variantOptions={variantOptions}
          initialVariant={preselectedVariant}
          allowedTypes={preselectedVariant ? ["IN", "ADJUSTMENT"] : undefined}
          dialogTitle={
            preselectedVariant ? "Reponer stock" : "Registrar movimiento"
          }
          onClose={() => {
            setDialogOpen(false);
            setPreselectedVariant(undefined);
          }}
          onSaved={handleMovementSaved}
          onUnauthorized={clearSession}
        />
      )}
    </div>
  );
}
