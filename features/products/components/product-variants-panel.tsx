"use client";

import { useState } from "react";
import { formatPen } from "@/lib/format/currency";
import { productsService } from "../products.service";
import type { AdminProductVariant } from "../types";
import { ConfirmActionDialog } from "./confirm-action-dialog";
import { VariantFormDialog } from "./variant-form-dialog";

interface ProductVariantsPanelProps {
  productId: string;
  productName: string;
  basePrice: number;
  variants: AdminProductVariant[];
  onVariantsChanged: () => void;
  onFeedback: (message: string) => void;
  onUnauthorized: () => void;
}

export function ProductVariantsPanel({
  productId,
  productName,
  basePrice,
  variants,
  onVariantsChanged,
  onFeedback,
  onUnauthorized,
}: ProductVariantsPanelProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingVariant, setEditingVariant] =
    useState<AdminProductVariant | null>(null);
  const [deletingVariant, setDeletingVariant] =
    useState<AdminProductVariant | null>(null);

  async function handleConfirmDelete() {
    if (!deletingVariant) return;
    await productsService.removeVariant(productId, deletingVariant.id);
    const label = `${deletingVariant.size} · ${deletingVariant.color}`;
    setDeletingVariant(null);
    onFeedback(`Variante ${label} eliminada.`);
    onVariantsChanged();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs text-muted-foreground">
          El stock se actualiza automáticamente con los pedidos y desde la
          sección Inventario.
        </p>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex h-9 w-fit items-center justify-center rounded-sm bg-foreground px-4 text-xs font-medium text-background transition hover:bg-foreground/90"
        >
          Agregar variante
        </button>
      </div>

      {variants.length === 0 ? (
        <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
          <h3 className="text-sm font-semibold text-foreground">
            Sin tallas ni colores registrados
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Agrega al menos una variante con su código y stock inicial para
            poder vender este producto.
          </p>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="mt-5 inline-flex h-9 items-center justify-center rounded-sm bg-foreground px-4 text-xs font-medium text-background transition hover:bg-foreground/90"
          >
            Agregar primera variante
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto border-y border-border bg-surface">
          <table className="w-full min-w-[660px] border-collapse text-left">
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
                  Talla
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Color
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Stock
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Mín.
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Precio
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
              {variants.map((variant) => {
                const isLowStock = variant.stock <= variant.minStock;
                const hasCustomPrice = variant.priceOverride !== null;

                return (
                  <tr
                    key={variant.id}
                    className="transition hover:bg-surface-muted/45"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-foreground sm:px-5">
                      {variant.sku}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      {variant.size}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {variant.color}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono text-sm font-medium tabular-nums ${
                        isLowStock ? "text-accent" : "text-foreground"
                      }`}
                    >
                      {variant.stock}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {variant.minStock}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-sm font-medium tabular-nums text-foreground">
                        {formatPen(variant.effectivePrice)}
                      </span>
                      {hasCustomPrice && (
                        <span className="ml-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-accent">
                          Especial
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right sm:px-5">
                      <div className="inline-flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => setEditingVariant(variant)}
                          className="text-xs font-medium text-foreground underline-offset-4 transition hover:underline"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingVariant(variant)}
                          className="text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-accent hover:underline"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isCreateOpen && (
        <VariantFormDialog
          key="create-variant"
          productId={productId}
          productName={productName}
          mode="create"
          basePrice={basePrice}
          onClose={() => setIsCreateOpen(false)}
          onSaved={(created) => {
            setIsCreateOpen(false);
            onFeedback(`Variante ${created.size} · ${created.color} agregada.`);
            onVariantsChanged();
          }}
          onUnauthorized={onUnauthorized}
        />
      )}

      {editingVariant && (
        <VariantFormDialog
          key={`edit-variant-${editingVariant.id}`}
          productId={productId}
          productName={productName}
          mode="edit"
          variant={editingVariant}
          basePrice={basePrice}
          onClose={() => setEditingVariant(null)}
          onSaved={(updated) => {
            setEditingVariant(null);
            onFeedback(`Cambios guardados en ${updated.size} · ${updated.color}.`);
            onVariantsChanged();
          }}
          onUnauthorized={onUnauthorized}
        />
      )}

      {deletingVariant && (
        <ConfirmActionDialog
          key={`delete-variant-${deletingVariant.id}`}
          eyebrow="Quitar variante"
          title={`¿Eliminar ${deletingVariant.size} · ${deletingVariant.color}?`}
          description="Esta combinación dejará de estar disponible en la tienda, pero se conservará su historial."
          confirmLabel="Eliminar"
          loadingLabel="Eliminando..."
          onConfirm={handleConfirmDelete}
          onClose={() => setDeletingVariant(null)}
          onUnauthorized={onUnauthorized}
        />
      )}
    </div>
  );
}
