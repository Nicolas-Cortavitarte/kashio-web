"use client";

import Link from "next/link";
import { getAdminNavItemsForRole } from "@/components/admin/admin-nav";
import { AdminNavIconSvg } from "@/components/admin/admin-nav-icon";
import { useAuth } from "@/features/auth/auth-provider";
import { ROLE_LABELS } from "@/features/auth/types";

function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

export function AdminDashboard() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  const sections = getAdminNavItemsForRole(user.role).filter(
    (item) => item.id !== "dashboard"
  );

  return (
    <div className="space-y-10">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            {ROLE_LABELS[user.role]}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Hola, {getFirstName(user.fullName)}
          </h1>
        </div>
        <p className="max-w-xs text-sm text-muted-foreground sm:text-right">
          {user.email}
        </p>
      </header>

      <section aria-labelledby="sections-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="sections-heading"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground"
          >
            Secciones
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {sections.length} disponibles para tu cuenta
          </span>
        </div>

        <ul className="divide-y divide-border border-y border-border bg-surface">
          {sections.map((item) => {
            const rowContent = (
              <>
                <div className="flex items-start gap-3.5 sm:items-center">
                  <span className="mt-0.5 text-muted-foreground sm:mt-0">
                    <AdminNavIconSvg icon={item.icon} className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {item.label}
                    </p>
                    <p className="text-[13px] text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>

                <span
                  className={`w-fit pl-7 font-mono text-[11px] uppercase tracking-[0.1em] sm:pl-0 ${
                    item.implemented
                      ? "text-accent"
                      : "text-muted-foreground"
                  }`}
                >
                  {item.implemented ? "Abrir →" : "Próximamente"}
                </span>
              </>
            );

            if (item.implemented) {
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="flex flex-col gap-2 px-4 py-4 transition hover:bg-surface-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    {rowContent}
                  </Link>
                </li>
              );
            }

            return (
              <li
                key={item.id}
                className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                {rowContent}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
