"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { isApiError } from "@/lib/api/client";
import {
  isValidOrderCode,
  isValidPhone,
  normalizePeruPhone,
} from "@/lib/validation/fields";
import { storefrontService } from "../storefront.service";
import type { PublicOrder } from "../types";
import { PublicOrderSummary } from "./public-order-summary";

export function TrackOrderView() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";
  const initialPhone = searchParams.get("phone") ?? "";

  const [orderCode, setOrderCode] = useState(initialCode);
  const [phone, setPhone] = useState(initialPhone);
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(
    Boolean(initialCode.trim() && initialPhone.trim())
  );

  useEffect(() => {
    const code = initialCode.trim();
    const tel = initialPhone.trim();
    if (!code || !tel) return;

    const controller = new AbortController();

    async function autoLookup() {
      try {
        const result = await storefrontService.trackOrder(
          code,
          tel,
          controller.signal
        );
        if (controller.signal.aborted) return;
        setOrder(result);
        setErrorMessage(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        setOrder(null);
        if (isApiError(error)) {
          if (error.status === 404) {
            setErrorMessage(
              "No encontramos un pedido con ese código y teléfono."
            );
          } else if (error.isRateLimited) {
            setErrorMessage(
              "Hiciste varias consultas seguidas. Espera un momento e intenta de nuevo."
            );
          } else {
            setErrorMessage(error.message);
          }
        } else {
          setErrorMessage("No pudimos consultar tu pedido.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }

    void autoLookup();
    return () => controller.abort();
  }, [initialCode, initialPhone]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSearching) return;

    const trimmedCode = orderCode.trim();
    const trimmedPhone = normalizePeruPhone(phone);

    if (!trimmedCode || !phone.trim()) {
      setErrorMessage("Ingresa tanto el código del pedido como tu celular.");
      return;
    }

    if (!isValidOrderCode(trimmedCode)) {
      setErrorMessage("Revisa el código de pedido (solo letras, números y guiones).");
      return;
    }

    if (!isValidPhone(trimmedPhone)) {
      setErrorMessage(
        "Ingresa un celular de Perú válido (9 dígitos, empieza con 9)."
      );
      return;
    }

    setErrorMessage(null);
    setOrder(null);
    setIsSearching(true);

    try {
      const result = await storefrontService.trackOrder(
        trimmedCode,
        trimmedPhone
      );
      setOrder(result);
    } catch (error) {
      if (isApiError(error)) {
        if (error.status === 404) {
          setErrorMessage(
            "No encontramos un pedido con ese código y teléfono."
          );
        } else if (error.isRateLimited) {
          setErrorMessage(
            "Hiciste varias consultas seguidas. Espera un momento e intenta de nuevo."
          );
        } else {
          setErrorMessage(error.message);
        }
      } else {
        setErrorMessage("No pudimos consultar tu pedido. Intenta nuevamente.");
      }
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-10 px-5 py-12 sm:px-8 sm:py-16">
      <header className="border-b border-border pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
          Seguimiento
        </p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.025em] text-foreground">
          Consulta tu pedido
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ingresa el código que recibiste al comprar y el teléfono que
          registraste.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-4 sm:grid-cols-12 sm:items-end"
      >
        <div className="space-y-1.5 sm:col-span-5">
          <label
            htmlFor="track-code"
            className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
          >
            Código de pedido
          </label>
          <input
            id="track-code"
            type="text"
            maxLength={32}
            placeholder="SC-A3F91C2B"
            value={orderCode}
            onChange={(event) => setOrderCode(event.target.value.toUpperCase())}
            disabled={isSearching}
            className="h-11 w-full rounded-sm border border-border-strong bg-surface px-3.5 font-mono text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-4">
          <label
            htmlFor="track-phone"
            className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
          >
            Celular
          </label>
          <input
            id="track-phone"
            type="tel"
            inputMode="numeric"
            maxLength={12}
            placeholder="999888777"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            disabled={isSearching}
            className="h-11 w-full rounded-sm border border-border-strong bg-surface px-3.5 text-sm tabular-nums text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={isSearching}
            className="flex h-11 w-full items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSearching ? "Buscando..." : "Buscar"}
          </button>
        </div>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-4 py-3 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {order && (
        <PublicOrderSummary
          order={order}
          customerPhone={normalizePeruPhone(phone) || initialPhone}
        />
      )}
    </div>
  );
}
