"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { ROLE_LABELS, type UserRole } from "@/features/auth/types";
import { isApiError } from "@/lib/api/client";
import { formatShortDate } from "@/lib/format/date";
import type { StaffUser } from "../types";
import { usersService } from "../users.service";
import { UserFormDialog } from "./user-form-dialog";

type LoadState = "loading" | "error" | "ready";

function UsersSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando equipo"
      className="border-y border-border bg-surface"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex h-14 items-center justify-between border-b border-border px-4 last:border-b-0 sm:px-5"
        >
          <div className="space-y-1.5">
            <div className="h-4 w-36 animate-pulse rounded-sm bg-surface-muted" />
            <div className="h-3 w-44 animate-pulse rounded-sm bg-surface-muted" />
          </div>
          <div className="h-4 w-20 animate-pulse rounded-sm bg-surface-muted" />
        </div>
      ))}
      <span className="sr-only">Cargando equipo...</span>
    </div>
  );
}

export function UsersManager() {
  const { user: currentUser, clearSession } = useAuth();

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const list = await usersService.getAll(controller.signal);
        if (controller.signal.aborted) return;
        setUsers(list);
        setLoadState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error) && error.isUnauthorized) {
          clearSession();
          return;
        }
        setLoadError(
          error instanceof Error
            ? error.message
            : "No pudimos cargar los miembros del equipo."
        );
        setLoadState("error");
      }
    }

    void loadUsers();
    return () => controller.abort();
  }, [reloadKey, clearSession]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((member) => {
      if (roleFilter && member.role !== roleFilter) return false;
      if (!query) return true;
      return (
        member.fullName.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query)
      );
    });
  }, [users, search, roleFilter]);

  function handleCreated(created: StaffUser) {
    setUsers((prev) => [created, ...prev]);
    setIsCreateOpen(false);
    setFeedback(
      `Cuenta creada para ${created.fullName} (${ROLE_LABELS[created.role]}).`
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Catálogo
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Equipo
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Crea cuentas para vendedores y administradores de Kashio.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex h-10 w-fit items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Nuevo miembro
        </button>
      </header>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between border border-l-2 border-border border-l-accent bg-surface px-4 py-3 text-sm text-foreground"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Cerrar
          </button>
        </div>
      )}

      {loadState === "ready" && users.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="w-full sm:max-w-xs">
              <label htmlFor="users-search" className="sr-only">
                Buscar integrante
              </label>
              <input
                id="users-search"
                type="search"
                placeholder="Buscar por nombre o correo..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-9 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
              />
            </div>

            <select
              aria-label="Filtrar por rol"
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as UserRole | "")
              }
              className="h-9 w-fit rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
            >
              <option value="">Todos los roles</option>
              <option value="ADMIN">Administradores</option>
              <option value="SELLER">Vendedores</option>
            </select>
          </div>

          <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
            {filteredUsers.length === users.length
              ? `${users.length} ${users.length === 1 ? "persona" : "personas"}`
              : `${filteredUsers.length} de ${users.length}`}
          </p>
        </div>
      )}

      {loadState === "loading" && <UsersSkeleton />}

      {loadState === "error" && (
        <div role="alert" className="border border-border bg-surface p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
            Error de carga
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {loadError ?? "No pudimos cargar el equipo."}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoadState("loading");
              setReloadKey((prev) => prev + 1);
            }}
            className="mt-5 inline-flex h-9 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background"
          >
            Reintentar
          </button>
        </div>
      )}

      {loadState === "ready" && users.length === 0 && (
        <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-foreground">
            Todavía no hay miembros registrados
          </h2>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background"
          >
            Crear primera cuenta
          </button>
        </div>
      )}

      {loadState === "ready" &&
        users.length > 0 &&
        filteredUsers.length === 0 && (
          <div className="border border-border bg-surface px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No hay coincidencias con esos filtros.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setRoleFilter("");
              }}
              className="mt-3 text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        )}

      {loadState === "ready" && filteredUsers.length > 0 && (
        <div className="overflow-x-auto border-y border-border bg-surface">
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                >
                  Nombre
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Correo
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Rol
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Estado
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                >
                  Alta
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredUsers.map((member) => {
                const isMe = currentUser?.id === member.id;
                return (
                  <tr
                    key={member.id}
                    className="transition hover:bg-surface-muted/45"
                  >
                    <td className="px-4 py-3.5 text-sm font-medium text-foreground sm:px-5">
                      <span>{member.fullName}</span>
                      {isMe && (
                        <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.08em] text-accent">
                          Tú
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">
                      {member.email}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-mono text-[11px] uppercase tracking-[0.08em] ${
                          member.role === "ADMIN"
                            ? "text-foreground"
                            : "text-muted-foreground"
                        }`}
                      >
                        {ROLE_LABELS[member.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      {member.isActive ? "Activo" : "Inactivo"}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs tabular-nums text-muted-foreground sm:px-5">
                      {formatShortDate(member.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isCreateOpen && (
        <UserFormDialog
          key="create-user"
          onClose={() => setIsCreateOpen(false)}
          onCreated={handleCreated}
          onUnauthorized={clearSession}
        />
      )}
    </div>
  );
}
