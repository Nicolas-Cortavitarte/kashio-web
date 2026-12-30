"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "../auth-provider";
import type { UserRole } from "../types";

interface RoleGuardProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <section className="border border-border bg-surface p-6 sm:p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          Acceso restringido
        </p>
        <h1 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-foreground">
          No tienes permiso para ver esta sección
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Esta pantalla está disponible únicamente para cuentas de
          administración de Kashio.
        </p>
        <Link
          href="/admin"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Volver al inicio
        </Link>
      </section>
    );
  }

  return <>{children}</>;
}
