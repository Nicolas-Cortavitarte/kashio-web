"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ProductPhoto } from "@/components/ui/product-photo";
import type { DeliveryType, PaymentMethod } from "@/features/orders/types";
import { isApiError } from "@/lib/api/client";
import { formatPen } from "@/lib/format/currency";
import {
  isValidPersonName,
  isValidPhone,
  normalizePeruPhone,
} from "@/lib/validation/fields";
import { useCart } from "../cart-provider";
import { storefrontService } from "../storefront.service";
import type { PublicOrder } from "../types";
import { PublicOrderSummary } from "./public-order-summary";

const DeliveryMapPicker = dynamic(
  () =>
    import("./delivery-map-picker").then((mod) => mod.DeliveryMapPicker),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse border border-border bg-surface-muted" />
    ),
  }
);

interface FieldErrors {
  customerName?: string;
  customerPhone?: string;
  deliveryZone?: string;
}

const DELIVERY_OPTIONS: {
  value: DeliveryType;
  label: string;
  hint: string;
}[] = [
  {
    value: "STORE_PICKUP",
    label: "Recojo en tienda",
    hint: "Sin costo de envío",
  },
  {
    value: "DELIVERY",
    label: "Delivery en Lima",
    hint: "Envío según distrito o zona",
  },
];

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "YAPE", label: "Yape" },
  { value: "PLIN", label: "Plin" },
  { value: "CASH", label: "Efectivo" },
  { value: "BANK_TRANSFER", label: "Transferencia bancaria" },
  { value: "POS", label: "POS / Tarjeta" },
];

export function CheckoutView() {
  const { items, subtotal, clearCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryType, setDeliveryType] =
    useState<DeliveryType>("STORE_PICKUP");
  const [deliveryZone, setDeliveryZone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("YAPE");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createdOrder, setCreatedOrder] = useState<PublicOrder | null>(null);
  const [submittedPhone, setSubmittedPhone] = useState("");

  function validate(): FieldErrors {
    const errors: FieldErrors = {};

    const trimmedName = customerName.trim();
    if (!trimmedName) {
      errors.customerName = "Ingresa tu nombre completo.";
    } else if (!isValidPersonName(trimmedName)) {
      errors.customerName = "Ingresa un nombre válido.";
    } else if (trimmedName.length > 120) {
      errors.customerName = "Máximo 120 caracteres.";
    }

    const normalizedPhone = normalizePeruPhone(customerPhone);
    if (!customerPhone.trim()) {
      errors.customerPhone = "Ingresa tu celular de Perú.";
    } else if (!isValidPhone(normalizedPhone)) {
      errors.customerPhone =
        "Ingresa un celular de Perú válido (9 dígitos, empieza con 9).";
    }

    if (deliveryType === "DELIVERY") {
      const trimmedZone = deliveryZone.trim();
      if (!trimmedZone) {
        errors.deliveryZone = "Indica tu distrito o zona de entrega.";
      } else if (trimmedZone.length < 3) {
        errors.deliveryZone = "Indica un distrito o zona más específica.";
      } else if (trimmedZone.length > 120) {
        errors.deliveryZone = "Máximo 120 caracteres.";
      }
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || items.length === 0) return;

    setSubmitError(null);
    const errors = validate();
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    const trimmedPhone = normalizePeruPhone(customerPhone);

    setIsSubmitting(true);
    try {
      const order = await storefrontService.createOrder({
        customerName: customerName.trim(),
        customerPhone: trimmedPhone,
        deliveryType,
        ...(deliveryType === "DELIVERY"
          ? { deliveryZone: deliveryZone.trim() }
          : {}),
        paymentMethod,
        items: items.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
      });

      setSubmittedPhone(trimmedPhone);
      setCreatedOrder(order);
      clearCart();
    } catch (error) {
      if (isApiError(error)) {
        if (error.isRateLimited) {
          setSubmitError(
            "Registraste varios pedidos seguidos. Espera un minuto y vuelve a intentarlo."
          );
        } else if (error.status === 409) {
          setSubmitError(
            "Alguna prenda de tu bolsa ya no tiene suficiente stock. Revisa las cantidades e intenta de nuevo."
          );
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError("No pudimos registrar tu pedido. Intenta nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (createdOrder) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-8 px-5 py-12 sm:px-8 sm:py-16">
        <header className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            Pedido registrado
          </p>
          <h1 className="text-3xl font-semibold tracking-[-0.025em] text-foreground">
            Gracias por tu compra, {createdOrder.customerName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Guarda tu código de seguimiento para consultar el estado de tu
            pedido en cualquier momento.
          </p>
        </header>

        <PublicOrderSummary
          order={createdOrder}
          customerPhone={submittedPhone}
        />

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/track?code=${encodeURIComponent(createdOrder.orderCode)}&phone=${encodeURIComponent(submittedPhone)}`}
            className="inline-flex h-11 items-center justify-center rounded-sm bg-foreground px-6 text-sm font-medium text-background transition hover:bg-foreground/90"
          >
            Seguir mi pedido
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-sm border border-border-strong bg-surface px-6 text-sm font-medium text-foreground transition hover:border-foreground"
          >
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-xl px-5 py-20 text-center sm:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Bolsa vacía
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-foreground">
          Aún no tienes artículos para pedir
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Elige al menos una prenda o zapatilla del catálogo para continuar.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-sm bg-foreground px-6 text-sm font-medium text-background transition hover:bg-foreground/90"
        >
          Explorar catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
        >
          <span aria-hidden="true">←</span>
          <span>Volver al catálogo</span>
        </Link>
      </div>

      <header className="border-b border-border pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
          Pedido en línea
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
          Finalizar pedido
        </h1>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="min-w-0 space-y-8 lg:col-span-7"
        >
          {submitError && (
            <div
              role="alert"
              className="rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-4 py-3 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
            >
              {submitError}
            </div>
          )}

          <fieldset className="min-w-0 space-y-4">
            <legend className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              1. Tus datos
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
                >
                  Nombre completo
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  maxLength={120}
                  placeholder="Ej. Andrea Torres"
                  value={customerName}
                  onChange={(event) => {
                    setCustomerName(event.target.value);
                    if (fieldErrors.customerName) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        customerName: undefined,
                      }));
                    }
                  }}
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-sm border border-border-strong bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
                />
                {fieldErrors.customerName && (
                  <p className="text-xs text-red-700 dark:text-red-400">
                    {fieldErrors.customerName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
                >
                  Celular / WhatsApp
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="numeric"
                  maxLength={12}
                  placeholder="999888777"
                  value={customerPhone}
                  onChange={(event) => {
                    setCustomerPhone(event.target.value);
                    if (fieldErrors.customerPhone) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        customerPhone: undefined,
                      }));
                    }
                  }}
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-sm border border-border-strong bg-surface px-3.5 text-sm tabular-nums text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
                />
                {fieldErrors.customerPhone && (
                  <p className="text-xs text-red-700 dark:text-red-400">
                    {fieldErrors.customerPhone}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          <fieldset className="min-w-0 space-y-4 border-t border-border pt-7">
            <legend className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              2. Entrega
            </legend>

            <div className="grid gap-3 sm:grid-cols-2">
              {DELIVERY_OPTIONS.map((option) => {
                const isSelected = deliveryType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setDeliveryType(option.value);
                      if (option.value === "STORE_PICKUP") {
                        setFieldErrors((prev) => ({
                          ...prev,
                          deliveryZone: undefined,
                        }));
                      }
                    }}
                    aria-pressed={isSelected}
                    className={`rounded-sm border p-4 text-left transition ${
                      isSelected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border-strong bg-surface text-foreground hover:border-foreground"
                    }`}
                  >
                    <p className="text-sm font-medium">{option.label}</p>
                    <p
                      className={`mt-0.5 text-xs ${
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

            {deliveryType === "DELIVERY" && (
              <div className="space-y-4 pt-1">
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-zone"
                    className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    Dirección o distrito en Lima
                  </label>
                  <input
                    id="checkout-zone"
                    type="text"
                    maxLength={120}
                    placeholder="Ej. Av. José Larco 123, Miraflores, Lima"
                    value={deliveryZone}
                    onChange={(event) => {
                      setDeliveryZone(event.target.value);
                      if (fieldErrors.deliveryZone) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          deliveryZone: undefined,
                        }));
                      }
                    }}
                    disabled={isSubmitting}
                    className="h-11 w-full rounded-sm border border-border-strong bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
                  />
                  {fieldErrors.deliveryZone && (
                    <p className="text-xs text-red-700 dark:text-red-400">
                      {fieldErrors.deliveryZone}
                    </p>
                  )}
                </div>

                <DeliveryMapPicker
                  onSelectAddress={(address) => {
                    setDeliveryZone(address);
                    if (fieldErrors.deliveryZone) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        deliveryZone: undefined,
                      }));
                    }
                  }}
                />
              </div>
            )}
          </fieldset>

          <fieldset className="min-w-0 space-y-4 border-t border-border pt-7">
            <legend className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              3. Medio de pago preferido
            </legend>

            <div className="flex flex-wrap gap-2.5">
              {PAYMENT_OPTIONS.map((option) => {
                const isSelected = paymentMethod === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setPaymentMethod(option.value)}
                    aria-pressed={isSelected}
                    className={`h-10 rounded-sm border px-4 text-xs font-medium transition ${
                      isSelected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border-strong bg-surface text-foreground hover:border-foreground"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-foreground px-6 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-[240px]"
          >
            {isSubmitting && (
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-background/30 border-t-background"
              />
            )}
            {isSubmitting ? "Registrando pedido..." : "Confirmar pedido"}
          </button>
        </form>

        <aside className="min-w-0 border border-border bg-surface p-6 lg:sticky lg:top-24 lg:col-span-5">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Resumen de tu bolsa
          </h2>

          <ul className="mt-4 divide-y divide-border border-y border-border">
            {items.map((item) => (
              <li
                key={item.variantId}
                className="flex items-start justify-between gap-4 py-3.5 text-sm"
              >
                <div className="flex min-w-0 gap-3">
                  <div className="relative h-14 w-12 shrink-0 overflow-hidden border border-border bg-surface-muted">
                    <ProductPhoto
                      src={item.imageUrl}
                      alt={item.productName}
                      sizes="48px"
                      fallbackLabel=""
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.size} · {item.color} · x{item.quantity}
                    </p>
                  </div>
                </div>
                <span className="whitespace-nowrap font-mono text-xs tabular-nums text-foreground">
                  {formatPen(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-foreground">
              <dt>Subtotal estimado</dt>
              <dd className="font-mono font-medium tabular-nums">
                {formatPen(subtotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <dt>Envío</dt>
              <dd>
                {deliveryType === "STORE_PICKUP"
                  ? "Gratis"
                  : "Calculado al registrar"}
              </dd>
            </div>
          </dl>

          <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
            El monto total oficial y la disponibilidad de stock se confirman al
            registrar tu pedido.
          </p>
        </aside>
      </div>
    </div>
  );
}
