"use client";

import { useState, type FormEvent } from "react";
import type { Category } from "@/features/categories/types";
import { isApiError } from "@/lib/api/client";
import { formatPen } from "@/lib/format/currency";
import { hasMaxTwoDecimals, isValidSlug } from "@/lib/validation/fields";
import { productsService } from "../products.service";
import type { AdminProduct } from "../types";
import {
  calculateMargin,
  slugifyProductName,
} from "../utils/product-helpers";

interface ProductFormProps {
  mode: "create" | "edit";
  product?: AdminProduct;
  categories: Category[];
  submitLabel: string;
  onCancel?: () => void;
  onSaved: (product: AdminProduct) => void;
  onUnauthorized: () => void;
}

interface FieldErrors {
  categoryId?: string;
  name?: string;
  slug?: string;
  description?: string;
  basePrice?: string;
  costPrice?: string;
}

export function ProductForm({
  mode,
  product,
  categories,
  submitLabel,
  onCancel,
  onSaved,
  onUnauthorized,
}: ProductFormProps) {
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? ""
  );
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [isSlugEdited, setIsSlugEdited] = useState(mode === "edit");
  const [description, setDescription] = useState(product?.description ?? "");
  const [basePrice, setBasePrice] = useState(
    product ? String(product.basePrice) : ""
  );
  const [costPrice, setCostPrice] = useState(
    product ? String(product.costPrice) : ""
  );
  const [isActive, setIsActive] = useState(product?.isActive ?? true);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parsedBase = Number(basePrice);
  const parsedCost = Number(costPrice);
  const showMargin =
    basePrice.trim() !== "" &&
    costPrice.trim() !== "" &&
    Number.isFinite(parsedBase) &&
    Number.isFinite(parsedCost) &&
    parsedBase > 0 &&
    parsedCost >= 0;
  const margin = showMargin ? calculateMargin(parsedBase, parsedCost) : null;

  function handleNameChange(value: string) {
    setName(value);
    if (!isSlugEdited) {
      setSlug(slugifyProductName(value));
    }
    if (fieldErrors.name) {
      setFieldErrors((prev) => ({ ...prev, name: undefined }));
    }
    if (!isSlugEdited && fieldErrors.slug) {
      setFieldErrors((prev) => ({ ...prev, slug: undefined }));
    }
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    const trimmedDescription = description.trim();

    if (!categoryId) {
      errors.categoryId = "Selecciona una categoría.";
    }

    if (!trimmedName) {
      errors.name = "Ingresa el nombre del producto.";
    } else if (trimmedName.length < 2) {
      errors.name = "Usa al menos 2 caracteres.";
    } else if (trimmedName.length > 150) {
      errors.name = "Máximo 150 caracteres.";
    }

    if (trimmedSlug && !isValidSlug(trimmedSlug)) {
      errors.slug = "Usa solo letras minúsculas, números y guiones.";
    } else if (trimmedSlug.length > 180) {
      errors.slug = "Máximo 180 caracteres.";
    }

    if (trimmedDescription.length > 2000) {
      errors.description = "Máximo 2000 caracteres.";
    }

    if (
      !basePrice.trim() ||
      !Number.isFinite(parsedBase) ||
      parsedBase < 0.01
    ) {
      errors.basePrice = "Ingresa un precio de venta mayor a 0.";
    } else if (!hasMaxTwoDecimals(basePrice)) {
      errors.basePrice = "Usa máximo 2 decimales (ej. 399.90).";
    }

    if (!costPrice.trim() || !Number.isFinite(parsedCost) || parsedCost < 0) {
      errors.costPrice = "Ingresa un costo válido (0 o mayor).";
    } else if (!hasMaxTwoDecimals(costPrice)) {
      errors.costPrice = "Usa máximo 2 decimales (ej. 220.00).";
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

    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    const trimmedDescription = description.trim();

    setIsSubmitting(true);
    try {
      const payload = {
        categoryId,
        name: trimmedName,
        ...(trimmedSlug ? { slug: trimmedSlug } : {}),
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        basePrice: parsedBase,
        costPrice: parsedCost,
        isActive,
      };

      const saved =
        mode === "edit" && product
          ? await productsService.update(product.id, payload)
          : await productsService.create(payload);

      onSaved(saved);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        if (error.status === 409) {
          setSubmitError("Ya existe un producto con ese enlace web.");
        } else if (error.isForbidden) {
          setSubmitError("No tienes permiso para modificar productos.");
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError("No pudimos guardar el producto. Intenta nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {submitError && (
        <div
          role="alert"
          className="rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
        >
          {submitError}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label
            htmlFor={`product-name-${mode}`}
            className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
          >
            Nombre
          </label>
          <input
            id={`product-name-${mode}`}
            type="text"
            maxLength={150}
            placeholder="Ej. Nike Air Force 1 Low"
            value={name}
            onChange={(event) => handleNameChange(event.target.value)}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.name)}
            className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          />
          {fieldErrors.name && (
            <p className="text-xs text-red-700 dark:text-red-400">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`product-category-${mode}`}
            className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
          >
            Categoría
          </label>
          <select
            id={`product-category-${mode}`}
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              if (fieldErrors.categoryId) {
                setFieldErrors((prev) => ({ ...prev, categoryId: undefined }));
              }
            }}
            disabled={isSubmitting || categories.length === 0}
            aria-invalid={Boolean(fieldErrors.categoryId)}
            className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          >
            {categories.length === 0 ? (
              <option value="">Sin categorías creadas</option>
            ) : (
              categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))
            )}
          </select>
          {fieldErrors.categoryId && (
            <p className="text-xs text-red-700 dark:text-red-400">
              {fieldErrors.categoryId}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`product-slug-${mode}`}
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Enlace web
            </label>
            {isSlugEdited && (
              <button
                type="button"
                onClick={() => {
                  setIsSlugEdited(false);
                  setSlug(slugifyProductName(name));
                  if (fieldErrors.slug) {
                    setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                  }
                }}
                disabled={isSubmitting}
                className="text-[11px] font-medium text-muted-foreground underline-offset-2 transition hover:text-foreground hover:underline disabled:opacity-50"
              >
                Generar
              </button>
            )}
          </div>
          <input
            id={`product-slug-${mode}`}
            type="text"
            maxLength={180}
            placeholder="nike-air-force-1-low"
            value={slug}
            onChange={(event) => {
              setIsSlugEdited(true);
              setSlug(event.target.value.toLowerCase());
              if (fieldErrors.slug) {
                setFieldErrors((prev) => ({ ...prev, slug: undefined }));
              }
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.slug)}
            className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          />
          {fieldErrors.slug && (
            <p className="text-xs text-red-700 dark:text-red-400">
              {fieldErrors.slug}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`product-base-price-${mode}`}
            className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
          >
            Precio de venta (S/)
          </label>
          <input
            id={`product-base-price-${mode}`}
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            placeholder="399.90"
            value={basePrice}
            onChange={(event) => {
              setBasePrice(event.target.value);
              if (fieldErrors.basePrice) {
                setFieldErrors((prev) => ({ ...prev, basePrice: undefined }));
              }
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.basePrice)}
            className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          />
          {fieldErrors.basePrice && (
            <p className="text-xs text-red-700 dark:text-red-400">
              {fieldErrors.basePrice}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`product-cost-price-${mode}`}
            className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
          >
            Costo interno (S/)
          </label>
          <input
            id={`product-cost-price-${mode}`}
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            placeholder="220.00"
            value={costPrice}
            onChange={(event) => {
              setCostPrice(event.target.value);
              if (fieldErrors.costPrice) {
                setFieldErrors((prev) => ({ ...prev, costPrice: undefined }));
              }
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.costPrice)}
            className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          />
          {fieldErrors.costPrice && (
            <p className="text-xs text-red-700 dark:text-red-400">
              {fieldErrors.costPrice}
            </p>
          )}
        </div>

        {margin && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border bg-surface-muted/60 px-3.5 py-2.5 sm:col-span-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Ganancia estimada por unidad
            </span>
            <span
              className={`font-mono text-xs font-medium tabular-nums ${
                margin.profit < 0 ? "text-accent" : "text-foreground"
              }`}
            >
              {formatPen(margin.profit)}
              {margin.percent !== null ? ` (${margin.percent.toFixed(1)}%)` : ""}
            </span>
          </div>
        )}

        <div className="space-y-1.5 sm:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`product-description-${mode}`}
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Descripción
            </label>
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
              {description.length}/2000
            </span>
          </div>
          <textarea
            id={`product-description-${mode}`}
            rows={3}
            maxLength={2000}
            placeholder="Materiales, corte, detalles de ajuste..."
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              if (fieldErrors.description) {
                setFieldErrors((prev) => ({ ...prev, description: undefined }));
              }
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.description)}
            className="w-full resize-y rounded-sm border border-border-strong bg-surface px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          />
          {fieldErrors.description && (
            <p className="text-xs text-red-700 dark:text-red-400">
              {fieldErrors.description}
            </p>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 sm:col-span-2">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            disabled={isSubmitting}
            className="h-4 w-4 rounded-sm border-border-strong accent-foreground"
          />
          <span className="text-sm text-foreground">
            Visible en la tienda pública
          </span>
        </label>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="h-10 rounded-sm border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition hover:border-foreground disabled:opacity-50"
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting || categories.length === 0}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting && (
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-background/30 border-t-background"
            />
          )}
          {isSubmitting ? "Guardando..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
