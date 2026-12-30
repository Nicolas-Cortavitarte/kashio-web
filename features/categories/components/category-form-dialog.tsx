"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isApiError } from "@/lib/api/client";
import { isValidSlug } from "@/lib/validation/fields";
import { categoriesService } from "../categories.service";
import type { Category } from "../types";
import { slugifyCategoryName } from "../utils/slugify";

interface CategoryFormDialogProps {
  mode: "create" | "edit";
  category?: Category;
  onClose: () => void;
  onSaved: (category: Category) => void;
  onUnauthorized: () => void;
}

interface FieldErrors {
  name?: string;
  slug?: string;
}

export function CategoryFormDialog({
  mode,
  category,
  onClose,
  onSaved,
  onUnauthorized,
}: CategoryFormDialogProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [isSlugEdited, setIsSlugEdited] = useState(mode === "edit");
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

  function handleNameChange(nextName: string) {
    setName(nextName);
    if (!isSlugEdited) {
      setSlug(slugifyCategoryName(nextName));
    }
    if (fieldErrors.name) {
      setFieldErrors((prev) => ({ ...prev, name: undefined }));
    }
    if (!isSlugEdited && fieldErrors.slug) {
      setFieldErrors((prev) => ({ ...prev, slug: undefined }));
    }
  }

  function handleSlugChange(nextSlug: string) {
    setIsSlugEdited(true);
    setSlug(nextSlug.toLowerCase());
    if (fieldErrors.slug) {
      setFieldErrors((prev) => ({ ...prev, slug: undefined }));
    }
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();

    if (!trimmedName) {
      errors.name = "Ingresa el nombre de la categoría.";
    } else if (trimmedName.length < 2) {
      errors.name = "Usa al menos 2 caracteres.";
    } else if (trimmedName.length > 80) {
      errors.name = "Máximo 80 caracteres.";
    }

    if (!trimmedSlug) {
      errors.slug = "Ingresa el enlace corto de la categoría.";
    } else if (!isValidSlug(trimmedSlug)) {
      errors.slug = "Usa solo letras minúsculas, números y guiones.";
    } else if (trimmedSlug.length > 100) {
      errors.slug = "Máximo 100 caracteres.";
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const errors = validate();
    setFieldErrors(errors);

    if (errors.name || errors.slug) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();

    setIsSubmitting(true);
    try {
      const saved =
        mode === "edit" && category
          ? await categoriesService.update(category.id, {
              name: trimmedName,
              slug: trimmedSlug,
            })
          : await categoriesService.create({
              name: trimmedName,
              slug: trimmedSlug,
            });
      onSaved(saved);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        if (error.status === 409) {
          setSubmitError("Ya existe una categoría con ese nombre o enlace.");
        } else if (error.isForbidden) {
          setSubmitError("No tienes permiso para modificar categorías.");
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError("No pudimos guardar los cambios. Intenta nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEdit = mode === "edit";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-dialog-title"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md border border-border bg-surface p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {isEdit ? "Editar registro" : "Nuevo registro"}
            </p>
            <h2
              id="category-dialog-title"
              className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground"
            >
              {isEdit ? "Editar categoría" : "Nueva categoría"}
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
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="category-name"
                className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
              >
                Nombre
              </label>
              <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                {name.length}/80
              </span>
            </div>
            <input
              id="category-name"
              name="name"
              type="text"
              autoFocus
              maxLength={80}
              placeholder="Ej. Zapatillas urbanas"
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={
                fieldErrors.name ? "category-name-error" : undefined
              }
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldErrors.name && (
              <p
                id="category-name-error"
                className="text-xs text-red-700 dark:text-red-400"
              >
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="category-slug"
                className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
              >
                Enlace web
              </label>
              {isSlugEdited && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSlugEdited(false);
                    setSlug(slugifyCategoryName(name));
                    if (fieldErrors.slug) {
                      setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                    }
                  }}
                  disabled={isSubmitting}
                  className="text-[11px] font-medium text-muted-foreground underline-offset-2 transition hover:text-foreground hover:underline disabled:opacity-50"
                >
                  Generar del nombre
                </button>
              )}
            </div>
            <input
              id="category-slug"
              name="slug"
              type="text"
              maxLength={100}
              placeholder="zapatillas-urbanas"
              value={slug}
              onChange={(event) => handleSlugChange(event.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.slug)}
              aria-describedby={
                fieldErrors.slug
                  ? "category-slug-error"
                  : "category-slug-hint"
              }
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldErrors.slug ? (
              <p
                id="category-slug-error"
                className="text-xs text-red-700 dark:text-red-400"
              >
                {fieldErrors.slug}
              </p>
            ) : (
              <p
                id="category-slug-hint"
                className="text-xs text-muted-foreground"
              >
                Se usará en la dirección de la tienda, sin espacios ni tildes.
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
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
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
                  : "Crear categoría"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
