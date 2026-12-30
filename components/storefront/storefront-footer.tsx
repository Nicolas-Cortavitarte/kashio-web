import Link from "next/link";

export function StorefrontFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 text-xs text-muted-foreground sm:grid-cols-3 sm:px-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-foreground">
            Kashio
          </p>
          <p className="mt-2 leading-relaxed">
            Ropa y zapatillas seleccionadas. Recojo en tienda y delivery en
            Lima, Perú.
          </p>
        </div>

        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-foreground">
            Pagos aceptados
          </p>
          <p className="mt-2 leading-relaxed">
            Yape · Plin · Efectivo · Transferencia bancaria · POS
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <Link
            href="/track"
            className="text-foreground underline-offset-4 transition hover:underline"
          >
            Seguir mi pedido
          </Link>
          <Link
            href="/login"
            className="text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
          >
            Acceso equipo
          </Link>
          <p className="mt-2 text-[11px] text-muted-foreground/80">
            Operado por SouCode
          </p>
        </div>
      </div>
    </footer>
  );
}
