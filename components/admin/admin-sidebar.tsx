"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { UserRole } from "@/features/auth/types";
import {
  ADMIN_NAV_GROUP_LABELS,
  getAdminNavItemsForRole,
  type AdminNavGroup,
} from "./admin-nav";
import { AdminNavIconSvg } from "./admin-nav-icon";

interface AdminSidebarProps {
  role: UserRole;
  isOpen: boolean;
  onClose: () => void;
}

const GROUP_ORDER: readonly AdminNavGroup[] = ["operation", "catalog"];

export function AdminSidebar({ role, isOpen, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const navItems = getAdminNavItemsForRole(role);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const content = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-14 items-center justify-between border-b border-border px-5">
        <Link
          href="/admin"
          onClick={onClose}
          className="text-sm font-semibold uppercase tracking-[0.22em] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Kashio
        </Link>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="rounded-sm p-1 text-muted-foreground transition hover:bg-surface-muted hover:text-foreground lg:hidden"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>

      <nav
        aria-label="Menú principal"
        className="flex-1 space-y-7 overflow-y-auto px-3 py-6"
      >
        {GROUP_ORDER.map((group) => {
          const items = navItems.filter((item) => item.group === group);
          if (items.length === 0) return null;

          return (
            <div key={group} className="space-y-1">
              <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {ADMIN_NAV_GROUP_LABELS[group]}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const isActive =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href);

                  if (!item.implemented) {
                    return (
                      <li key={item.id}>
                        <span
                          aria-disabled="true"
                          className="flex cursor-default items-center justify-between px-3 py-2 text-[13px] text-muted-foreground/75"
                        >
                          <span className="flex items-center gap-2.5">
                            <AdminNavIconSvg icon={item.icon} />
                            {item.label}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground/60">
                            Pronto
                          </span>
                        </span>
                      </li>
                    );
                  }

                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={isActive ? "page" : undefined}
                        className={`relative flex items-center gap-2.5 rounded-sm px-3 py-2 text-[13px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          isActive
                            ? "bg-surface-muted font-medium text-foreground"
                            : "text-foreground/75 hover:bg-surface-muted/70 hover:text-foreground"
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1.5 left-0 top-1.5 w-[2px] bg-accent"
                          />
                        )}
                        <AdminNavIconSvg icon={item.icon} />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-border px-5 py-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span>Ver tienda</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-60 shrink-0 border-r border-border lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {isOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full w-68 max-w-[82vw] border-r border-border">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
