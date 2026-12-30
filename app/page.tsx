import Link from "next/link";

const STORE_HIGHLIGHTS = [
  { label: "Categorías", value: "Ropa · Zapatillas" },
  { label: "Entrega", value: "Recojo en tienda y delivery Lima" },
  { label: "Pagos", value: "Yape · Plin · Efectivo · Transferencia · POS" },
] as const;

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/"
            className="text-sm font-semibold uppercase tracking-[0.22em] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Kashio
          </Link>

          <Link
            href="/login"
            className="text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Acceso equipo
          </Link>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-end gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:py-24">
        <div className="lg:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            Lima, Perú
          </p>
          <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-6xl">
            Ropa y zapatillas seleccionadas para el día a día.
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Nuestra tienda en línea abre pronto. Por ahora, el equipo puede
            gestionar pedidos, stock y ventas desde el panel interno.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/admin"
              className="inline-flex h-11 items-center justify-center rounded-sm bg-foreground px-6 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Entrar al panel
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-sm border border-border-strong bg-surface px-6 text-sm font-medium text-foreground transition hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Iniciar sesión
            </Link>
          </div>
        </div>

        <aside className="border-t border-border pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          <dl className="divide-y divide-border">
            {STORE_HIGHLIGHTS.map((item) => (
              <div key={item.label} className="py-5 first:pt-0 last:pb-0">
                <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-foreground">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 text-xs text-muted-foreground sm:px-8">
          <span className="font-medium tracking-[0.14em] text-foreground uppercase">
            Kashio
          </span>
          <span>Operado por SouCode</span>
        </div>
      </footer>
    </main>
  );
}
