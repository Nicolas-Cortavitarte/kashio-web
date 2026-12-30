import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

function LoginFormFallback() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="space-y-2">
        <div className="h-3.5 w-24 animate-pulse rounded-sm bg-surface-muted" />
        <div className="h-11 w-full animate-pulse rounded-sm bg-surface-muted" />
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-20 animate-pulse rounded-sm bg-surface-muted" />
        <div className="h-11 w-full animate-pulse rounded-sm bg-surface-muted" />
      </div>
      <div className="h-11 w-full animate-pulse rounded-sm bg-surface-muted" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-12">
      <aside className="hidden flex-col justify-between bg-ink-panel p-10 text-ink-panel-foreground lg:col-span-5 lg:flex xl:p-14">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-sm font-semibold uppercase tracking-[0.22em] text-ink-panel-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Kashio
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-panel-muted">
            Interno
          </span>
        </div>

        <div className="space-y-6 border-t border-ink-panel-border pt-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            Tienda · Lima
          </p>
          <h2 className="max-w-sm text-3xl font-medium leading-[1.15] tracking-[-0.025em] xl:text-4xl">
            Pedidos, inventario y caja en un solo lugar.
          </h2>
          <p className="max-w-xs text-sm leading-relaxed text-ink-panel-muted">
            Acceso exclusivo para administración y vendedores de Kashio.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-ink-panel-border pt-5 text-xs text-ink-panel-muted">
          <span>Kashio Store</span>
          <span>SouCode</span>
        </div>
      </aside>

      <section
        aria-label="Inicio de sesión"
        className="flex flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-7 lg:py-12"
      >
        <div className="flex items-center justify-between lg:justify-end">
          <Link
            href="/"
            className="text-sm font-semibold uppercase tracking-[0.22em] text-foreground lg:hidden"
          >
            Kashio
          </Link>
          <Link
            href="/"
            className="text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
          >
            Volver al inicio
          </Link>
        </div>

        <div className="mx-auto w-full max-w-[380px] py-12">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[28px]">
              Ingresar al panel
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Usa el correo y la contraseña de tu cuenta de equipo.
            </p>
          </div>

          <Suspense fallback={<LoginFormFallback />}>
            <LoginForm />
          </Suspense>
        </div>

        <p className="mx-auto w-full max-w-[380px] border-t border-border pt-4 text-xs text-muted-foreground">
          ¿Problemas para entrar? Solicita acceso a la administración de Kashio.
        </p>
      </section>
    </main>
  );
}
