"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { isApiError } from "@/lib/api/client";
import { formatShortDate } from "@/lib/format/date";
import { categoriesService } from "../categories.service";
import type { Category } from "../types";
import { CategoryFormDialog } from "./category-form-dialog";
import { DeleteCategoryDialog } from "./delete-category-dialog";

type LoadState = "loading" | "error" | "ready";

function CategoriesSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando categorías"
      className="border-y border-border bg-surface"
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex h-14 items-center justify-between border-b border-border px-4 last:border-b-0 sm:px-5"
        >
          <div className="flex items-center gap-6">
            <div className="h-4 w-36 animate-pulse rounded-sm bg-surface-muted" />
            <div className="hidden h-3.5 w-28 animate-pulse rounded-sm bg-surface-muted sm:block" />
          </div>
          <div className="h-4 w-20 animate-pulse rounded-sm bg-surface-muted" />
        </div>
      ))}
      <span className="sr-only">Cargando categorías...</span>
    </div>
  );
}

export function CategoriesManager() {
  const { clearSession } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const data = await categoriesService.getAll(controller.signal);
        if (controller.signal.aborted) return;
        setCategories(data);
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
            : "No pudimos cargar las categorías."
        );
        setLoadState("error");
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, [clearSession, reloadKey]);

  function handleRetry() {
    setLoadState("loading");
    setLoadError(null);
    setReloadKey((prev) => prev + 1);
  }

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.slug.toLowerCase().includes(query)
    );
  }, [categories, search]);

  function handleCreated(created: Category) {
    setCategories((prev) =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name, "es"))
    );
    setIsCreateOpen(false);
    setFeedback(`Categoría “${created.name}” creada.`);
  }

  function handleUpdated(updated: Category) {
    setCategories((prev) =>
      prev
        .map((item) => (item.id === updated.id ? updated : item))
        .sort((a, b) => a.name.localeCompare(b.name, "es"))
    );
    setEditingCategory(null);
    setFeedback(`Cambios guardados en “${updated.name}”.`);
  }

  function handleDeleted(deletedId: string, deletedName: string) {
    setCategories((prev) => prev.filter((item) => item.id !== deletedId));
    setDeletingCategory(null);
    setFeedback(`Categoría “${deletedName}” eliminada.`);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Catálogo
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Categorías
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Organiza las secciones de ropa y zapatillas que verán tus clientes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex h-10 w-fit items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Nueva categoría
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
            aria-label="Ocultar aviso"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Cerrar
          </button>
        </div>
      )}

      {loadState === "ready" && categories.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full max-w-xs">
            <label htmlFor="categories-search" className="sr-only">
              Buscar categoría
            </label>
            <input
              id="categories-search"
              type="search"
              placeholder="Buscar por nombre o enlace..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-9 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
            />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
            {filteredCategories.length === categories.length
              ? `${categories.length} ${categories.length === 1 ? "categoría" : "categorías"}`
              : `${filteredCategories.length} de ${categories.length}`}
          </p>
        </div>
      )}

      {loadState === "loading" && <CategoriesSkeleton />}

      {loadState === "error" && (
        <div
          role="alert"
          className="border border-border bg-surface p-6 sm:p-8"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
            Error de carga
          </p>
          <h2 className="mt-1.5 text-base font-semibold text-foreground">
            No pudimos cargar las categorías
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {loadError ?? "Intenta nuevamente en unos segundos."}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-5 inline-flex h-9 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90"
          >
            Reintentar
          </button>
        </div>
      )}

      {loadState === "ready" && categories.length === 0 && (
        <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-foreground">
            Todavía no hay categorías
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            Crea tu primera categoría (por ejemplo, Zapatillas o Poleras) para
            empezar a ordenar el catálogo.
          </p>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="mt-6 inline-flex h-10 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90"
          >
            Crear primera categoría
          </button>
        </div>
      )}

      {loadState === "ready" &&
        categories.length > 0 &&
        filteredCategories.length === 0 && (
          <div className="border border-border bg-surface px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No encontramos resultados para “{search.trim()}”.
            </p>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="mt-3 text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
            >
              Limpiar búsqueda
            </button>
          </div>
        )}

      {loadState === "ready" && filteredCategories.length > 0 && (
        <div className="overflow-x-auto border-y border-border bg-surface">
          <table className="w-full min-w-[540px] border-collapse text-left">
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
                  Enlace web
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Actualizada
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                >
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCategories.map((category) => (
                <tr
                  key={category.id}
                  className="transition hover:bg-surface-muted/45"
                >
                  <td className="px-4 py-3.5 text-sm font-medium text-foreground sm:px-5">
                    {category.name}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                    /{category.slug}
                  </td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-muted-foreground">
                    {formatShortDate(category.updatedAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right sm:px-5">
                    <div className="inline-flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setEditingCategory(category)}
                        className="text-xs font-medium text-foreground underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingCategory(category)}
                        className="text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isCreateOpen && (
        <CategoryFormDialog
          key="create-category"
          mode="create"
          onClose={() => setIsCreateOpen(false)}
          onSaved={handleCreated}
          onUnauthorized={clearSession}
        />
      )}

      {editingCategory && (
        <CategoryFormDialog
          key={`edit-${editingCategory.id}`}
          mode="edit"
          category={editingCategory}
          onClose={() => setEditingCategory(null)}
          onSaved={handleUpdated}
          onUnauthorized={clearSession}
        />
      )}

      {deletingCategory && (
        <DeleteCategoryDialog
          key={`delete-${deletingCategory.id}`}
          category={deletingCategory}
          onClose={() => setDeletingCategory(null)}
          onDeleted={handleDeleted}
          onUnauthorized={clearSession}
        />
      )}
    </div>
  );
}
