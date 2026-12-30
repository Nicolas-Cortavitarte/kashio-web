"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../auth-provider";

function AdminSessionSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando panel"
      className="flex min-h-screen bg-background"
    >
      <div className="hidden w-60 border-r border-border bg-surface p-5 lg:block">
        <div className="mb-10 h-4 w-24 animate-pulse rounded-sm bg-surface-muted" />
        <div className="space-y-2.5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-8 w-full animate-pulse rounded-sm bg-surface-muted"
            />
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-14 items-center justify-end border-b border-border bg-surface px-6">
          <div className="h-6 w-32 animate-pulse rounded-sm bg-surface-muted" />
        </div>
        <div className="p-6 sm:p-8">
          <div className="h-7 w-52 animate-pulse rounded-sm bg-surface-muted" />
          <div className="mt-8 border-t border-border">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex h-16 items-center border-b border-border"
              >
                <div className="h-4 w-48 animate-pulse rounded-sm bg-surface-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Cargando tu panel...</span>
    </div>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, errorMessage, ensureSessionChecked, refreshSession } =
    useAuth();

  useEffect(() => {
    void ensureSessionChecked();
  }, [ensureSessionChecked]);

  useEffect(() => {
    if (status === "unauthenticated") {
      const nextParam = encodeURIComponent(pathname || "/admin");
      router.replace(`/login?next=${nextParam}`);
    }
  }, [status, pathname, router]);

  if (status === "idle" || status === "loading" || status === "unauthenticated") {
    return <AdminSessionSkeleton />;
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm border border-border bg-surface p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
            Sin conexión
          </p>
          <h1 className="mt-2 text-lg font-semibold text-foreground">
            No pudimos abrir tu panel
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {errorMessage ??
              "Hubo un problema de conexión. Intenta nuevamente en unos segundos."}
          </p>
          <button
            type="button"
            onClick={() => void refreshSession()}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
