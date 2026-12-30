"use client";

import { useEffect, useState } from "react";
import { isApiError } from "@/lib/api/client";

interface ConfirmActionDialogProps {
  eyebrow: string;
  title: string;
  description: string;
  confirmLabel: string;
  loadingLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  onUnauthorized: () => void;
}

export function ConfirmActionDialog({
  eyebrow,
  title,
  description,
  confirmLabel,
  loadingLabel,
  onConfirm,
  onClose,
  onUnauthorized,
}: ConfirmActionDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isLoading) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLoading, onClose]);

  async function handleConfirm() {
    if (isLoading) return;
    setErrorMessage(null);
    setIsLoading(true);
    try {
      await onConfirm();
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        setErrorMessage(error.message);
      } else {
        setErrorMessage("No pudimos completar esta acción. Intenta nuevamente.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
      aria-describedby="confirm-action-description"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => {
          if (!isLoading) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md border border-border bg-surface p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
          {eyebrow}
        </p>
        <h2
          id="confirm-action-title"
          className="mt-1.5 text-lg font-semibold tracking-[-0.02em] text-foreground"
        >
          {title}
        </h2>
        <p
          id="confirm-action-description"
          className="mt-2 text-sm leading-relaxed text-muted-foreground"
        >
          {description}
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
            disabled={isLoading}
            className="h-10 rounded-sm border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition hover:border-foreground disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isLoading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-accent px-5 text-sm font-medium text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white"
              />
            )}
            {isLoading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
