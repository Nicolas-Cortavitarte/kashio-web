"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { isApiError } from "@/lib/api/client";
import { inventoryService } from "../inventory.service";
import type {
  InventoryMovement,
  InventoryMovementType,
  VariantOption,
} from "../types";

interface MovementFormDialogProps {
  variantOptions: VariantOption[];
  initialVariant?: VariantOption;
  allowedTypes?: readonly InventoryMovementType[];
  dialogTitle?: string;
  onClose: () => void;
  onSaved: (movement: InventoryMovement, variantLabel: string) => void;
  onUnauthorized: () => void;
}

interface FieldErrors {
  variantId?: string;
  quantity?: string;
  reason?: string;
}

const TYPE_OPTIONS: {
  value: InventoryMovementType;
  label: string;
  hint: string;
}[] = [
  { value: "IN", label: "Entrada", hint: "Compras o reposición" },
  { value: "OUT", label: "Salida", hint: "Merma o retiro manual" },
  { value: "ADJUSTMENT", label: "Ajuste", hint: "Conteo o devoluciones" },
];

export function MovementFormDialog({
  variantOptions,
  initialVariant,
  allowedTypes,
  dialogTitle = "Registrar movimiento",
  onClose,
  onSaved,
  onUnauthorized,
}: MovementFormDialogProps) {
  const visibleTypeOptions = useMemo(
    () =>
      allowedTypes && allowedTypes.length > 0
        ? TYPE_OPTIONS.filter((option) => allowedTypes.includes(option.value))
        : TYPE_OPTIONS,
    [allowedTypes]
  );

  const [variantId, setVariantId] = useState(
    initialVariant?.id ?? variantOptions[0]?.id ?? ""
  );
  const [type, setType] = useState<InventoryMovementType>(
    visibleTypeOptions[0]?.value ?? "IN"
  );
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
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

  const groupedVariants = useMemo(() => {
    const groups = new Map<string, VariantOption[]>();
    for (const option of variantOptions) {
      const list = groups.get(option.productName) ?? [];
      list.push(option);
      groups.set(option.productName, list);
    }
    return Array.from(groups.entries());
  }, [variantOptions]);

  const selectedVariant = useMemo(
    () =>
      variantOptions.find((option) => option.id === variantId) ??
      (initialVariant?.id === variantId ? initialVariant : undefined),
    [variantOptions, variantId, initialVariant]
  );

  const parsedQuantity = Number(quantity);
  const isValidNumber =
    quantity.trim() !== "" &&
    Number.isInteger(parsedQuantity) &&
    parsedQuantity >= 0;

  const previewFinalStock = useMemo(() => {
    if (!selectedVariant || !isValidNumber) return null;
    if (type === "IN") return selectedVariant.stock + parsedQuantity;
    if (type === "OUT") return selectedVariant.stock - parsedQuantity;
    return parsedQuantity;
  }, [selectedVariant, isValidNumber, type, parsedQuantity]);

  function handleTypeChange(nextType: InventoryMovementType) {
    setType(nextType);
    if (nextType === "ADJUSTMENT" && selectedVariant) {
      setQuantity(String(selectedVariant.stock));
    } else if (quantity.trim() === "0") {
      setQuantity("1");
    }
    if (fieldErrors.quantity) {
      setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
    }
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};

    if (!variantId) {
      errors.variantId = "Selecciona un producto y variante.";
    }

    if (quantity.trim() === "" || !Number.isInteger(parsedQuantity)) {
      errors.quantity = "Ingresa un número entero.";
    } else if (type === "ADJUSTMENT") {
      if (parsedQuantity < 0) {
        errors.quantity = "El conteo debe ser 0 o mayor.";
      }
    } else {
      if (parsedQuantity < 1) {
        errors.quantity = "Ingresa al menos 1 unidad.";
      } else if (
        type === "OUT" &&
        selectedVariant &&
        parsedQuantity > selectedVariant.stock
      ) {
        errors.quantity = `Solo hay ${selectedVariant.stock} disponibles.`;
      }
    }

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      errors.reason = "Indica brevemente el motivo.";
    } else if (trimmedReason.length < 3) {
      errors.reason = "Describe el motivo con al menos 3 caracteres.";
    } else if (trimmedReason.length > 200) {
      errors.reason = "Máximo 200 caracteres.";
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

    setIsSubmitting(true);
    try {
      const movement = await inventoryService.createMovement({
        variantId,
        type,
        quantity: parsedQuantity,
        reason: reason.trim(),
      });
      const label = selectedVariant
        ? `${selectedVariant.productName} · ${selectedVariant.size} · ${selectedVariant.color}`
        : "la variante";
      onSaved(movement, label);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        if (error.isForbidden) {
          setSubmitError("No tienes permiso para registrar movimientos.");
        } else if (error.status === 409) {
          setSubmitError(
            "No hay suficiente stock para completar esta salida."
          );
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError(
          "No pudimos registrar el movimiento. Intenta nuevamente."
        );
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
      aria-labelledby="movement-dialog-title"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 my-auto w-full max-w-lg border border-border bg-surface p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Inventario
            </p>
            <h2
              id="movement-dialog-title"
              className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground"
            >
              {dialogTitle}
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

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          {submitError && (
            <div
              role="alert"
              className="rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
            >
              {submitError}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="movement-variant"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Producto y variante
            </label>
            <select
              id="movement-variant"
              value={variantId}
              onChange={(event) => {
                setVariantId(event.target.value);
                if (fieldErrors.variantId) {
                  setFieldErrors((prev) => ({ ...prev, variantId: undefined }));
                }
              }}
              disabled={isSubmitting || variantOptions.length === 0}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            >
              {variantOptions.length === 0 && !initialVariant ? (
                <option value="">No hay variantes disponibles</option>
              ) : (
                <>
                  {initialVariant &&
                    !variantOptions.some((o) => o.id === initialVariant.id) && (
                      <option value={initialVariant.id}>
                        {initialVariant.productName} · {initialVariant.size} ·{" "}
                        {initialVariant.color} (Stock: {initialVariant.stock})
                      </option>
                    )}
                  {groupedVariants.map(([productName, options]) => (
                    <optgroup key={productName} label={productName}>
                      {options.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.size} · {option.color} — {option.sku} (Stock:{" "}
                          {option.stock})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </>
              )}
            </select>
            {fieldErrors.variantId && (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldErrors.variantId}
              </p>
            )}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Tipo de movimiento
            </legend>
            <div
              className={`grid gap-2 ${
                visibleTypeOptions.length === 2 ? "grid-cols-2" : "grid-cols-3"
              }`}
            >
              {visibleTypeOptions.map((option) => {
                const isSelected = type === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleTypeChange(option.value)}
                    aria-pressed={isSelected}
                    className={`rounded-sm border px-3 py-2.5 text-left transition ${
                      isSelected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border-strong bg-surface text-foreground hover:border-foreground"
                    }`}
                  >
                    <p className="text-xs font-medium">{option.label}</p>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        isSelected
                          ? "text-background/75"
                          : "text-muted-foreground"
                      }`}
                    >
                      {option.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label
              htmlFor="movement-quantity"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              {type === "ADJUSTMENT"
                ? "Nuevo stock físico contado"
                : "Cantidad de unidades"}
            </label>
            <input
              id="movement-quantity"
              type="number"
              min={type === "ADJUSTMENT" ? "0" : "1"}
              step="1"
              inputMode="numeric"
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                if (fieldErrors.quantity) {
                  setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                }
              }}
              disabled={isSubmitting}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldErrors.quantity && (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldErrors.quantity}
              </p>
            )}
          </div>

          {selectedVariant && previewFinalStock !== null && (
            <div className="flex items-center justify-between border-y border-border bg-surface-muted/60 px-3.5 py-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Vista previa de stock
              </span>
              <span
                className={`font-mono text-xs font-medium tabular-nums ${
                  previewFinalStock < 0 ? "text-accent" : "text-foreground"
                }`}
              >
                {selectedVariant.stock} → {previewFinalStock}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="movement-reason"
                className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
              >
                Motivo
              </label>
              <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                {reason.length}/200
              </span>
            </div>
            <input
              id="movement-reason"
              type="text"
              maxLength={200}
              placeholder={
                type === "IN"
                  ? "Ej. Compra o reposición de proveedor"
                  : type === "OUT"
                    ? "Ej. Prenda dañada en almacén"
                    : "Ej. Devolución, cancelación o conteo físico"
              }
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (fieldErrors.reason) {
                  setFieldErrors((prev) => ({ ...prev, reason: undefined }));
                }
              }}
              disabled={isSubmitting}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldErrors.reason && (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldErrors.reason}
              </p>
            )}
          </div>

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
              disabled={isSubmitting || (!variantId && variantOptions.length === 0)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-background/30 border-t-background"
                />
              )}
              {isSubmitting ? "Registrando..." : "Guardar movimiento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
