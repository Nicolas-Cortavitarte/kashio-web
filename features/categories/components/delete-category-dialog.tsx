"use client";

import { useEffect, useState } from "react";
import { isApiError } from "@/lib/api/client";
import { categoriesService } from "../categories.service";
import type { Category } from "../types";

interface DeleteCategoryDialogProps {
  category: Category;
  onClose: () => void;
  onDeleted: (deletedId: string, deletedName: string) => void;
  onUnauthorized: () => void;
}

export function DeleteCategoryDialog({
  category,
  onClose,
  onDeleted,
  onUnauthorized,
}: DeleteCategoryDialogProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isDeleting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDeleting, onClose]);

  async function handleConfirm() {
    if (isDeleting) return;

    setErrorMessage(null);
    setIsDeleting(true);
    try {
      await categoriesService.remove(category.id);
      onDeleted(category.id, category.name);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        if (error.status === 409) {
          setErrorMessage(
            "No puedes eliminar esta categoría porque aún tiene productos asignados."
          );
        } else if (error.isForbidden) {
          setErrorMessage("No tienes permiso para eliminar categorías.");
        } else {
          setErrorMessage(error.message);
        }
      } else {
        setErrorMessage("No pudimos eliminar la categoría. Intenta nuevamente.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-category-title"
      aria-describedby="delete-category-description"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => {
          if (!isDeleting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md border border-border bg-surface p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
          Confirmar eliminación
        </p>
        <h2
          id="delete-category-title"
          className="mt-1.5 text-lg font-semibold tracking-[-0.02em] text-foreground"
        >
          ¿Eliminar “{category.name}”?
        </h2>
        <p
          id="delete-category-description"
          className="mt-2 text-sm leading-relaxed text-muted-foreground"
        >
          Esta acción quitará la categoría del listado de la tienda y no se
          puede deshacer.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="h-10 rounded-sm border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition hover:border-foreground disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isDeleting}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-accent px-5 text-sm font-medium text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white"
              />
            )}
            {isDeleting ? "Eliminando..." : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
}
