"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isApiError } from "@/lib/api/client";
import { formatPen } from "@/lib/format/currency";
import { hasMaxTwoDecimals } from "@/lib/validation/fields";
import { cashRegistersService } from "../cash-registers.service";
import type { CashRegisterDetail } from "../types";

interface CloseCashDialogProps {
  cashRegister: CashRegisterDetail;
  onClose: () => void;
  onClosed: (closed: CashRegisterDetail) => void;
  onUnauthorized: () => void;
}

export function CloseCashDialog({
  cashRegister,
  onClose,
  onClosed,
  onUnauthorized,
}: CloseCashDialogProps) {
  const expectedCash = cashRegister.summary.expectedCash;

  const [actualCash, setActualCash] = useState(String(expectedCash));
  const [notes, setNotes] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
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

  const parsedActual = Number(actualCash);
  const hasValidAmount =
    actualCash.trim() !== "" &&
    Number.isFinite(parsedActual) &&
    parsedActual >= 0;
  const difference = hasValidAmount ? parsedActual - expectedCash : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setFieldError(null);
    setSubmitError(null);

    if (!hasValidAmount) {
      setFieldError("Ingresa un monto contado válido (0 o mayor).");
      return;
    }

    if (!hasMaxTwoDecimals(actualCash)) {
      setFieldError("Usa máximo 2 decimales (ej. 150.50).");
      return;
    }

    const trimmedNotes = notes.trim();
    if (trimmedNotes.length > 500) {
      setFieldError("Las notas pueden tener máximo 500 caracteres.");
      return;
    }

    setIsSubmitting(true);
    try {
      const closed = await cashRegistersService.close(cashRegister.id, {
        actualCash: parsedActual,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      });
      onClosed(closed);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        setSubmitError(error.message);
      } else {
        setSubmitError("No pudimos cerrar la caja. Intenta nuevamente.");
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
      aria-labelledby="close-cash-title"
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
              Cierre de turno
            </p>
            <h2
              id="close-cash-title"
              className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground"
            >
              Cerrar caja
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

          <div className="flex items-center justify-between border-y border-border bg-surface-muted/60 px-3.5 py-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Efectivo esperado
            </span>
            <span className="font-mono text-sm font-medium tabular-nums text-foreground">
              {formatPen(expectedCash)}
            </span>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="close-actual-cash"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Efectivo contado (S/)
            </label>
            <input
              id="close-actual-cash"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              autoFocus
              value={actualCash}
              onChange={(event) => {
                setActualCash(event.target.value);
                if (fieldError) setFieldError(null);
              }}
              disabled={isSubmitting}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldError && (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldError}
              </p>
            )}
          </div>

          {difference !== null && (
            <div className="flex items-center justify-between border-y border-border px-3.5 py-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Diferencia
              </span>
              <span
                className={`font-mono text-xs font-medium tabular-nums ${
                  Math.abs(difference) < 0.005
                    ? "text-foreground"
                    : "text-accent"
                }`}
              >
                {Math.abs(difference) < 0.005
                  ? "Cuadre exacto (S/ 0.00)"
                  : `${difference > 0 ? "Sobrante" : "Faltante"} (${difference > 0 ? "+" : ""}${formatPen(difference)})`}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="close-cash-notes"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Notas de cierre (opcional)
            </label>
            <textarea
              id="close-cash-notes"
              rows={2}
              maxLength={500}
              placeholder="Ej. Contado y entregado a administración"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={isSubmitting}
              className="w-full resize-y rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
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
              className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-background/30 border-t-background"
                />
              )}
              {isSubmitting ? "Cerrando..." : "Confirmar cierre"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
