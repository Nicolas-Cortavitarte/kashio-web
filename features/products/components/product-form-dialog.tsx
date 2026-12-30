"use client";

import { useEffect } from "react";
import type { Category } from "@/features/categories/types";
import type { AdminProduct } from "../types";
import { ProductForm } from "./product-form";

interface ProductFormDialogProps {
  categories: Category[];
  onClose: () => void;
  onCreated: (product: AdminProduct) => void;
  onUnauthorized: () => void;
}

export function ProductFormDialog({
  categories,
  onClose,
  onCreated,
  onUnauthorized,
}: ProductFormDialogProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-product-dialog-title"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 my-auto w-full max-w-xl border border-border bg-surface p-6">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Nuevo registro
            </p>
            <h2
              id="create-product-dialog-title"
              className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground"
            >
              Crear producto
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-sm p-1 text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <ProductForm
          mode="create"
          categories={categories}
          submitLabel="Crear y añadir fotos"
          onCancel={onClose}
          onSaved={onCreated}
          onUnauthorized={onUnauthorized}
        />
      </div>
    </div>
  );
}
