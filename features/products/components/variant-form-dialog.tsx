"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isApiError } from "@/lib/api/client";
import { hasMaxTwoDecimals, isValidSku } from "@/lib/validation/fields";
import { productsService } from "../products.service";
import type { AdminProductVariant } from "../types";
import { generateVariantSku } from "../utils/product-helpers";

interface VariantFormDialogProps {
  productId: string;
  productName: string;
  mode: "create" | "edit";
  variant?: AdminProductVariant;
  basePrice: number;
  onClose: () => void;
  onSaved: (variant: AdminProductVariant) => void;
  onUnauthorized: () => void;
}

interface FieldErrors {
  sku?: string;
  size?: string;
  color?: string;
  initialStock?: string;
  minStock?: string;
  priceOverride?: string;
}

export function VariantFormDialog({
  productId,
  productName,
  mode,
  variant,
  basePrice,
  onClose,
  onSaved,
  onUnauthorized,
}: VariantFormDialogProps) {
  const isEdit = mode === "edit";

  const [sku, setSku] = useState(
    variant?.sku ?? (isEdit ? "" : generateVariantSku(productName, "", ""))
  );
  const [isSkuEdited, setIsSkuEdited] = useState(isEdit);
  const [size, setSize] = useState(variant?.size ?? "");
  const [color, setColor] = useState(variant?.color ?? "");
  const [initialStock, setInitialStock] = useState("0");
  const [minStock, setMinStock] = useState(
    variant ? String(variant.minStock) : "2"
  );
  const [priceOverride, setPriceOverride] = useState(
    variant?.priceOverride !== null && variant?.priceOverride !== undefined
      ? String(variant.priceOverride)
      : ""
  );

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  function handleSizeChange(nextSize: string) {
    setSize(nextSize);
    if (!isSkuEdited) {
      setSku(generateVariantSku(productName, nextSize, color));
      if (fieldErrors.sku) {
        setFieldErrors((prev) => ({ ...prev, sku: undefined }));
      }
    }
    if (fieldErrors.size) {
      setFieldErrors((prev) => ({ ...prev, size: undefined }));
    }
  }

  function handleColorChange(nextColor: string) {
    setColor(nextColor);
    if (!isSkuEdited) {
      setSku(generateVariantSku(productName, size, nextColor));
      if (fieldErrors.sku) {
        setFieldErrors((prev) => ({ ...prev, sku: undefined }));
      }
    }
    if (fieldErrors.color) {
      setFieldErrors((prev) => ({ ...prev, color: undefined }));
    }
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};

    if (!sku.trim()) {
      errors.sku = "Ingresa el código de esta variante.";
    } else if (sku.trim().length > 60) {
      errors.sku = "Máximo 60 caracteres.";
    } else if (!isValidSku(sku.trim().toUpperCase())) {
      errors.sku = "Usa solo letras, números y guiones (sin espacios).";
    }

    if (!size.trim()) {
      errors.size = "Ingresa la talla.";
    } else if (size.trim().length > 20) {
      errors.size = "Máximo 20 caracteres.";
    }

    if (!color.trim()) {
      errors.color = "Ingresa el color.";
    } else if (color.trim().length > 40) {
      errors.color = "Máximo 40 caracteres.";
    }

    if (!isEdit) {
      const parsedInitial = Number(initialStock);
      if (
        initialStock.trim() === "" ||
        !Number.isInteger(parsedInitial) ||
        parsedInitial < 0
      ) {
        errors.initialStock = "Ingresa un número entero mayor o igual a 0.";
      }
    }

    const parsedMin = Number(minStock);
    if (
      minStock.trim() === "" ||
      !Number.isInteger(parsedMin) ||
      parsedMin < 0
    ) {
      errors.minStock = "Ingresa un número entero mayor o igual a 0.";
    }

    if (priceOverride.trim() !== "") {
      const parsedPrice = Number(priceOverride);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0.01) {
        errors.priceOverride = "Debe ser mayor a 0 (o déjalo vacío).";
      } else if (!hasMaxTwoDecimals(priceOverride)) {
        errors.priceOverride = "Usa máximo 2 decimales (ej. 429.90).";
      }
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const errors = validate();
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    const trimmedPrice = priceOverride.trim();
    const parsedPriceOverride = trimmedPrice === "" ? null : Number(trimmedPrice);

    setIsSubmitting(true);
    try {
      const saved =
        isEdit && variant
          ? await productsService.updateVariant(productId, variant.id, {
              sku: sku.trim(),
              size: size.trim(),
              color: color.trim(),
              minStock: Number(minStock),
              priceOverride: parsedPriceOverride,
            })
          : await productsService.createVariant(productId, {
              sku: sku.trim(),
              size: size.trim(),
              color: color.trim(),
              initialStock: Number(initialStock),
              minStock: Number(minStock),
              ...(parsedPriceOverride !== null
                ? { priceOverride: parsedPriceOverride }
                : {}),
            });

      onSaved(saved);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        if (error.status === 409) {
          setSubmitError(
            "Ya existe una variante con ese código o combinación de talla y color."
          );
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError("No pudimos guardar la variante. Intenta nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="variant-dialog-title"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 my-auto w-full max-w-md border border-border bg-surface p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {isEdit ? "Editar variante" : "Nueva variante"}
            </p>
            <h2
              id="variant-dialog-title"
              className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground"
            >
              {isEdit ? `${variant?.size} · ${variant?.color}` : "Agregar talla o color"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar ventana"
            className="rounded-sm p-1 text-muted-foreground transition hover:bg-surface-muted hover:text-foreground disabled:opacity-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
            >
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="variant-size"
                className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
              >
                Talla
              </label>
              <input
                id="variant-size"
                type="text"
                autoFocus={!isEdit}
                maxLength={20}
                placeholder="42 / M"
                value={size}
                onChange={(event) => handleSizeChange(event.target.value)}
                disabled={isSubmitting}
                className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
              />
              {fieldErrors.size && (
                <p className="text-xs text-red-700 dark:text-red-400">
                  {fieldErrors.size}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="variant-color"
                className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
              >
                Color
              </label>
              <input
                id="variant-color"
                type="text"
                maxLength={40}
                placeholder="Negro"
                value={color}
                onChange={(event) => handleColorChange(event.target.value)}
                disabled={isSubmitting}
                className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
              />
              {fieldErrors.color && (
                <p className="text-xs text-red-700 dark:text-red-400">
                  {fieldErrors.color}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="variant-sku"
                className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
              >
                Código (SKU)
              </label>
              {isSkuEdited && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSkuEdited(false);
                    setSku(generateVariantSku(productName, size, color));
                    if (fieldErrors.sku) {
                      setFieldErrors((prev) => ({ ...prev, sku: undefined }));
                    }
                  }}
                  disabled={isSubmitting}
                  className="text-[11px] font-medium text-muted-foreground underline-offset-2 transition hover:text-foreground hover:underline disabled:opacity-50"
                >
                  Generar automáticamente
                </button>
              )}
            </div>
            <input
              id="variant-sku"
              type="text"
              maxLength={60}
              placeholder="Se genera con el nombre, talla y color"
              value={sku}
              onChange={(event) => {
                setIsSkuEdited(true);
                setSku(event.target.value.toUpperCase());
                if (fieldErrors.sku) {
                  setFieldErrors((prev) => ({ ...prev, sku: undefined }));
                }
              }}
              disabled={isSubmitting}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldErrors.sku ? (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldErrors.sku}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Se arma solo al completar talla y color; puedes ajustarlo si lo
                necesitas.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {!isEdit && (
              <div className="space-y-1.5">
                <label
                  htmlFor="variant-initial-stock"
                  className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
                >
                  Stock inicial
                </label>
                <input
                  id="variant-initial-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={initialStock}
                  onChange={(event) => {
                    setInitialStock(event.target.value);
                    if (fieldErrors.initialStock) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        initialStock: undefined,
                      }));
                    }
                  }}
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
                />
                {fieldErrors.initialStock && (
                  <p className="text-xs text-red-700 dark:text-red-400">
                    {fieldErrors.initialStock}
                  </p>
                )}
              </div>
            )}

            <div className={`space-y-1.5 ${isEdit ? "col-span-2" : ""}`}>
              <label
                htmlFor="variant-min-stock"
                className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
              >
                Alerta stock mínimo
              </label>
              <input
                id="variant-min-stock"
                type="number"
                min="0"
                step="1"
                value={minStock}
                onChange={(event) => {
                  setMinStock(event.target.value);
                  if (fieldErrors.minStock) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      minStock: undefined,
                    }));
                  }
                }}
                disabled={isSubmitting}
                className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
              />
              {fieldErrors.minStock && (
                <p className="text-xs text-red-700 dark:text-red-400">
                  {fieldErrors.minStock}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="variant-price-override"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Precio especial (S/, opcional)
            </label>
            <input
              id="variant-price-override"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              placeholder={`Usa precio base (${basePrice.toFixed(2)})`}
              value={priceOverride}
              onChange={(event) => {
                setPriceOverride(event.target.value);
                if (fieldErrors.priceOverride) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    priceOverride: undefined,
                  }));
                }
              }}
              disabled={isSubmitting}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldErrors.priceOverride ? (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldErrors.priceOverride}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Déjalo vacío para cobrar el precio general del producto.
              </p>
            )}
          </div>

          {isEdit && variant && (
            <p className="border-y border-border bg-surface-muted/60 px-3 py-2 text-xs text-muted-foreground">
              Stock actual:{" "}
              <span className="font-mono font-medium tabular-nums text-foreground">
                {variant.stock}
              </span>
              . Para cambiar existencias usa la sección Inventario.
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 rounded-sm border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition hover:border-foreground disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-background/30 border-t-background"
                />
              )}
              {isSubmitting
                ? "Guardando..."
                : isEdit
                  ? "Guardar cambios"
                  : "Agregar variante"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
