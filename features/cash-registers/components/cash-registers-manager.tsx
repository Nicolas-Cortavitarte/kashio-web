"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { isApiError } from "@/lib/api/client";
import type { PaginationMeta } from "@/lib/api/types";
import { formatPen } from "@/lib/format/currency";
import { formatDateTime } from "@/lib/format/date";
import { hasMaxTwoDecimals } from "@/lib/validation/fields";
import { cashRegistersService } from "../cash-registers.service";
import {
  CASH_STATUS_LABELS,
  type CashRegister,
  type CashRegisterDetail,
  type CashRegisterStatus,
} from "../types";
import { CashRegisterDetailView } from "./cash-register-detail-view";
import { CloseCashDialog } from "./close-cash-dialog";

type CashTab = "current" | "history";
type LoadState = "loading" | "error" | "ready";

const PAGE_LIMIT = 15;

export function CashRegistersManager() {
  const { isAdmin, clearSession } = useAuth();

  const [activeTab, setActiveTab] = useState<CashTab>("current");
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [currentRegister, setCurrentRegister] =
    useState<CashRegisterDetail | null>(null);
  const [currentState, setCurrentState] = useState<LoadState>("loading");
  const [currentError, setCurrentError] = useState<string | null>(null);

  const [openingAmount, setOpeningAmount] = useState("0");
  const [openingNotes, setOpeningNotes] = useState("");
  const [openError, setOpenError] = useState<string | null>(null);
  const [isOpening, setIsOpening] = useState(false);

  const [isCloseOpen, setIsCloseOpen] = useState(false);

  const [history, setHistory] = useState<CashRegister[]>([]);
  const [historyMeta, setHistoryMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });
  const [historyPage, setHistoryPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<CashRegisterStatus | "">("");
  const [historyState, setHistoryState] = useState<LoadState>("loading");
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(
    null
  );
  const [selectedDetail, setSelectedDetail] =
    useState<CashRegisterDetail | null>(null);
  const [detailState, setDetailState] = useState<LoadState>("loading");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCurrent() {
      try {
        const result = await cashRegistersService.getCurrent(controller.signal);
        if (controller.signal.aborted) return;
        setCurrentRegister(result ?? null);
        setCurrentState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error)) {
          if (error.isUnauthorized) {
            clearSession();
            return;
          }
          if (error.status === 404) {
            setCurrentRegister(null);
            setCurrentState("ready");
            return;
          }
          setCurrentError(error.message);
        } else {
          setCurrentError("No pudimos consultar el estado de la caja.");
        }
        setCurrentState("error");
      }
    }

    void loadCurrent();
    return () => controller.abort();
  }, [reloadKey, clearSession]);

  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();

    async function loadHistory() {
      try {
        const response = await cashRegistersService.getAll(
          {
            page: historyPage,
            limit: PAGE_LIMIT,
            status: statusFilter || undefined,
          },
          controller.signal
        );
        if (controller.signal.aborted) return;
        setHistory(response.data);
        setHistoryMeta(response.meta);
        setHistoryState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error) && error.isUnauthorized) {
          clearSession();
          return;
        }
        setHistoryError(
          error instanceof Error
            ? error.message
            : "No pudimos cargar el historial de cajas."
        );
        setHistoryState("error");
      }
    }

    void loadHistory();
    return () => controller.abort();
  }, [isAdmin, historyPage, statusFilter, reloadKey, clearSession]);

  useEffect(() => {
    if (!selectedHistoryId) return;
    const controller = new AbortController();

    async function loadDetail() {
      try {
        const detail = await cashRegistersService.getById(
          selectedHistoryId!,
          controller.signal
        );
        if (controller.signal.aborted) return;
        setSelectedDetail(detail);
        setDetailState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error) && error.isUnauthorized) {
          clearSession();
          return;
        }
        setDetailState("error");
      }
    }

    void loadDetail();
    return () => controller.abort();
  }, [selectedHistoryId, clearSession]);

  useEffect(() => {
    if (!selectedHistoryId) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedHistoryId(null);
        setSelectedDetail(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedHistoryId]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function handleOpenCash(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isOpening) return;

    setOpenError(null);
    const parsedAmount = Number(openingAmount);
    if (
      openingAmount.trim() === "" ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount < 0
    ) {
      setOpenError("Ingresa un monto inicial válido (0 o mayor).");
      return;
    }

    if (!hasMaxTwoDecimals(openingAmount)) {
      setOpenError("Usa máximo 2 decimales (ej. 150.00).");
      return;
    }

    const trimmedNotes = openingNotes.trim();
    if (trimmedNotes.length > 500) {
      setOpenError("Las notas pueden tener máximo 500 caracteres.");
      return;
    }

    setIsOpening(true);
    try {
      await cashRegistersService.open({
        openingAmount: parsedAmount,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      });
      setOpeningAmount("0");
      setOpeningNotes("");
      setFeedback("Caja abierta. Ya puedes confirmar pedidos.");
      setCurrentState("loading");
      setHistoryState("loading");
      setReloadKey((prev) => prev + 1);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          clearSession();
          return;
        }
        if (error.status === 409) {
          setOpenError("Ya hay una caja abierta en este momento.");
          setReloadKey((prev) => prev + 1);
        } else {
          setOpenError(error.message);
        }
      } else {
        setOpenError("No pudimos abrir la caja. Intenta nuevamente.");
      }
    } finally {
      setIsOpening(false);
    }
  }

  function handleClosed() {
    setIsCloseOpen(false);
    setCurrentRegister(null);
    setFeedback("Caja cerrada correctamente.");
    setCurrentState("loading");
    setHistoryState("loading");
    setReloadKey((prev) => prev + 1);
  }

  function openHistoryDetail(id: string) {
    setSelectedDetail(null);
    setDetailState("loading");
    setSelectedHistoryId(id);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Operación
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Caja
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Controla la apertura, el cierre y el resumen de ventas por medio de
            pago.
          </p>
        </div>

        {activeTab === "current" && currentState === "ready" && currentRegister && (
          <button
            type="button"
            onClick={() => setIsCloseOpen(true)}
            className="inline-flex h-10 w-fit items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            Cerrar caja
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

      {isAdmin && (
        <div
          role="tablist"
          aria-label="Vistas de caja"
          className="flex gap-6 overflow-x-auto border-b border-border"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "current"}
            onClick={() => setActiveTab("current")}
            className={`relative shrink-0 pb-3 text-sm font-medium transition ${
              activeTab === "current"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Caja actual
            {activeTab === "current" && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
              />
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            onClick={() => setActiveTab("history")}
            className={`relative shrink-0 pb-3 text-sm font-medium transition ${
              activeTab === "history"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Historial
            {activeTab === "history" && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
              />
            )}
          </button>
        </div>
      )}

      {activeTab === "current" && (
        <>
          {currentState === "loading" && (
            <div
              role="status"
              aria-label="Cargando caja actual"
              className="space-y-4"
            >
              <div className="h-24 animate-pulse border border-border bg-surface" />
              <div className="h-56 animate-pulse border border-border bg-surface" />
              <span className="sr-only">Cargando caja actual...</span>
            </div>
          )}

          {currentState === "error" && (
            <div role="alert" className="border border-border bg-surface p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Error de carga
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {currentError ?? "No pudimos consultar la caja."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCurrentState("loading");
                  setReloadKey((prev) => prev + 1);
                }}
                className="mt-4 h-9 rounded-sm bg-foreground px-4 text-sm font-medium text-background"
              >
                Reintentar
              </button>
            </div>
          )}

          {currentState === "ready" && !currentRegister && (
            <section className="max-w-lg border border-border bg-surface p-6 sm:p-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Caja cerrada
              </p>
              <h2 className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-foreground">
                Abre la caja para empezar el turno
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Necesitas una caja abierta para poder confirmar pedidos.
              </p>

              <form onSubmit={handleOpenCash} noValidate className="mt-6 space-y-4">
                {openError && (
                  <div
                    role="alert"
                    className="rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
                  >
                    {openError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="opening-amount"
                    className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    Monto inicial en efectivo (S/)
                  </label>
                  <input
                    id="opening-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    value={openingAmount}
                    onChange={(event) => setOpeningAmount(event.target.value)}
                    disabled={isOpening}
                    className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="opening-notes"
                    className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    Notas (opcional)
                  </label>
                  <input
                    id="opening-notes"
                    type="text"
                    maxLength={500}
                    placeholder="Ej. Sencillo turno mañana"
                    value={openingNotes}
                    onChange={(event) => setOpeningNotes(event.target.value)}
                    disabled={isOpening}
                    className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isOpening}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isOpening && (
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-background/30 border-t-background"
                    />
                  )}
                  {isOpening ? "Abriendo caja..." : "Abrir caja"}
                </button>
              </form>
            </section>
          )}

          {currentState === "ready" && currentRegister && (
            <CashRegisterDetailView cashRegister={currentRegister} />
          )}
        </>
      )}

      {activeTab === "history" && isAdmin && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <select
              aria-label="Filtrar cajas por estado"
              value={statusFilter}
              onChange={(event) => {
                setHistoryState("loading");
                setStatusFilter(event.target.value as CashRegisterStatus | "");
                setHistoryPage(1);
              }}
              className="h-9 w-fit rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
            >
              <option value="">Todos los estados</option>
              <option value="OPEN">Abiertas</option>
              <option value="CLOSED">Cerradas</option>
            </select>

            {historyState === "ready" && (
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
                {historyMeta.total}{" "}
                {historyMeta.total === 1 ? "registro" : "registros"}
              </p>
            )}
          </div>

          {historyState === "loading" && (
            <div className="h-48 animate-pulse border-y border-border bg-surface" />
          )}

          {historyState === "error" && (
            <div role="alert" className="border border-border bg-surface p-6">
              <p className="text-sm text-muted-foreground">
                {historyError ?? "No pudimos cargar el historial."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setHistoryState("loading");
                  setReloadKey((prev) => prev + 1);
                }}
                className="mt-4 h-9 rounded-sm bg-foreground px-4 text-sm font-medium text-background"
              >
                Reintentar
              </button>
            </div>
          )}

          {historyState === "ready" && history.length === 0 && (
            <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
              <p className="text-sm font-medium text-foreground">
                No hay registros de caja para mostrar.
              </p>
            </div>
          )}

          {historyState === "ready" && history.length > 0 && (
            <>
              <div className="overflow-x-auto border-y border-border bg-surface">
                <table className="w-full min-w-[620px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border">
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                      >
                        Apertura
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Cierre
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Inicial
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Contado
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        Estado
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                      >
                        Detalle
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {history.map((item) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-surface-muted/45"
                      >
                        <td className="px-4 py-3.5 text-xs tabular-nums text-foreground sm:px-5">
                          {formatDateTime(item.openedAt)}
                        </td>
                        <td className="px-4 py-3.5 text-xs tabular-nums text-muted-foreground">
                          {item.closedAt ? formatDateTime(item.closedAt) : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-foreground">
                          {formatPen(item.openingAmount)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                          {item.actualCash !== null
                            ? formatPen(item.actualCash)
                            : "—"}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`font-mono text-[11px] uppercase tracking-[0.08em] ${
                              item.status === "OPEN"
                                ? "text-accent"
                                : "text-muted-foreground"
                            }`}
                          >
                            {CASH_STATUS_LABELS[item.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right sm:px-5">
                          <button
                            type="button"
                            onClick={() => openHistoryDetail(item.id)}
                            className="text-xs font-medium text-foreground underline-offset-4 transition hover:underline"
                          >
                            Ver resumen
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {historyMeta.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
                    Página {historyMeta.page} de {historyMeta.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={historyMeta.page <= 1}
                      onClick={() => {
                        setHistoryState("loading");
                        setHistoryPage((prev) => Math.max(1, prev - 1));
                      }}
                      className="h-9 rounded-sm border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      disabled={historyMeta.page >= historyMeta.totalPages}
                      onClick={() => {
                        setHistoryState("loading");
                        setHistoryPage((prev) =>
                          Math.min(historyMeta.totalPages, prev + 1)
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

      {isCloseOpen && currentRegister && (
        <CloseCashDialog
          key={currentRegister.id}
          cashRegister={currentRegister}
          onClose={() => setIsCloseOpen(false)}
          onClosed={handleClosed}
          onUnauthorized={clearSession}
        />
      )}

      {selectedHistoryId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-detail-title"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => {
              setSelectedHistoryId(null);
              setSelectedDetail(null);
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 my-auto w-full max-w-3xl border border-border bg-surface p-6">
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Resumen de turno
                </p>
                <h2
                  id="history-detail-title"
                  className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground"
                >
                  Detalle de caja
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedHistoryId(null);
                  setSelectedDetail(null);
                }}
                aria-label="Cerrar ventana"
                className="rounded-sm p-1 text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            {detailState === "loading" && (
              <div className="h-52 animate-pulse border border-border bg-surface-muted/40" />
            )}
            {detailState === "error" && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No pudimos cargar el resumen de esta caja.
              </p>
            )}
            {detailState === "ready" && selectedDetail && (
              <CashRegisterDetailView cashRegister={selectedDetail} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
