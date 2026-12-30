"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/features/storefront/cart-provider";

export function StorefrontHeader() {
  const pathname = usePathname();
  const { totalItems, openDrawer } = useCart();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          className="text-sm font-semibold uppercase tracking-[0.24em] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Kashio
        </Link>

        <nav aria-label="Navegación de la tienda" className="flex items-center gap-5 sm:gap-7">
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={`text-xs font-medium transition ${
              pathname === "/"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Catálogo
          </Link>

          <Link
            href="/track"
            aria-current={pathname === "/track" ? "page" : undefined}
            className={`text-xs font-medium transition ${
              pathname === "/track"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Seguir pedido
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Abrir bolsa de compras (${totalItems} artículos)`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>Bolsa</span>
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              ({totalItems})
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
