"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "@/features/storefront/cart-provider";
import { formatPen } from "@/lib/format/currency";

export function CartDrawer() {
  const {
    items,
    totalItems,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeDrawer();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Bolsa de compras"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-surface">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <h2 className="text-sm font-semibold text-foreground">
            Bolsa{" "}
            <span className="font-mono text-xs font-normal tabular-nums text-muted-foreground">
              ({totalItems})
            </span>
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Cerrar bolsa"
            className="rounded-sm p-1.5 text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Tu bolsa está vacía
            </p>
            <p className="mt-1.5 max-w-xs text-xs text-muted-foreground">
              Explora el catálogo y agrega las prendas o zapatillas que te
              gusten.
            </p>
            <button
              type="button"
              onClick={closeDrawer}
              className="mt-6 h-10 rounded-sm border border-border-strong px-5 text-xs font-medium text-foreground transition hover:border-foreground"
            >
              Seguir viendo productos
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-4 py-5">
                  <Link
                    href={`/products/${item.productSlug}`}
                    onClick={closeDrawer}
                    className="h-24 w-20 shrink-0 overflow-hidden border border-border bg-surface-muted"
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        Kashio
                      </div>
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.productSlug}`}
                          onClick={closeDrawer}
                          className="block truncate text-sm font-medium text-foreground hover:underline underline-offset-4"
                        >
                          {item.productName}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.size} · {item.color}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        aria-label={`Quitar ${item.productName}`}
                        className="text-xs text-muted-foreground transition hover:text-accent"
                      >
                        Quitar
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-border-strong">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity - 1)
                          }
                          aria-label="Disminuir cantidad"
                          className="flex h-7 w-7 items-center justify-center text-sm text-foreground transition hover:bg-surface-muted"
                        >
                          −
                        </button>
                        <span className="min-w-[2rem] text-center font-mono text-xs tabular-nums text-foreground">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity + 1)
                          }
                          aria-label="Aumentar cantidad"
                          className="flex h-7 w-7 items-center justify-center text-sm text-foreground transition hover:bg-surface-muted disabled:opacity-35"
                        >
                          +
                        </button>
                      </div>

                      <p className="font-mono text-sm tabular-nums text-foreground">
                        {formatPen(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="space-y-4 border-t border-border bg-surface p-5">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Subtotal
                </span>
                <span className="font-mono text-base font-medium tabular-nums text-foreground">
                  {formatPen(subtotal)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                El costo de envío se calcula según tu distrito al confirmar el
                pedido.
              </p>
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="flex h-11 w-full items-center justify-center rounded-sm bg-foreground text-sm font-medium text-background transition hover:bg-foreground/90"
              >
                Continuar al pedido
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
