"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { categoriesService } from "@/features/categories/categories.service";
import type { Category } from "@/features/categories/types";
import { isApiError } from "@/lib/api/client";
import type { PaginationMeta } from "@/lib/api/types";
import { formatPen } from "@/lib/format/currency";
import { productsService } from "../products.service";
import type { AdminProduct } from "../types";
import { calculateMargin } from "../utils/product-helpers";
import { ConfirmActionDialog } from "./confirm-action-dialog";
import { ProductFormDialog } from "./product-form-dialog";

type LoadState = "loading" | "error" | "ready";
type StatusFilter = "all" | "active" | "inactive";

const PAGE_LIMIT = 12;

function ProductsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando productos"
      className="border-y border-border bg-surface"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex h-16 items-center justify-between border-b border-border px-4 last:border-b-0 sm:px-5"
        >
          <div className="space-y-2">
            <div className="h-4 w-44 animate-pulse rounded-sm bg-surface-muted" />
            <div className="h-3 w-28 animate-pulse rounded-sm bg-surface-muted" />
          </div>
          <div className="h-4 w-24 animate-pulse rounded-sm bg-surface-muted" />
        </div>
      ))}
      <span className="sr-only">Cargando productos...</span>
    </div>
  );
}

export function ProductsManager() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });
  const [categories, setCategories] = useState<Category[]>([]);

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deactivatingProduct, setDeactivatingProduct] =
    useState<AdminProduct | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const list = await categoriesService.getAll(controller.signal);
        if (controller.signal.aborted) return;
        setCategories(list);
      } catch {
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        const response = await productsService.getAdminList(
          {
            page,
            limit: PAGE_LIMIT,
            search: debouncedSearch || undefined,
            categoryId: categoryFilter || undefined,
            isActive:
              statusFilter === "all" ? undefined : statusFilter === "active",
          },
          controller.signal
        );
        if (controller.signal.aborted) return;
        setProducts(response.data);
        setMeta(response.meta);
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
            : "No pudimos cargar los productos."
        );
        setLoadState("error");
      }
    }

    void loadProducts();
    return () => controller.abort();
  }, [page, debouncedSearch, categoryFilter, statusFilter, reloadKey, clearSession]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categories]);

  const hasActiveFilters = Boolean(
    debouncedSearch || categoryFilter || statusFilter !== "all"
  );

  function handleRetry() {
    setLoadState("loading");
    setLoadError(null);
    setReloadKey((prev) => prev + 1);
  }

  function handleCategoryChange(nextCategory: string) {
    setLoadState("loading");
    setCategoryFilter(nextCategory);
    setPage(1);
  }

  function handleStatusChange(nextStatus: StatusFilter) {
    setLoadState("loading");
    setStatusFilter(nextStatus);
    setPage(1);
  }

  function handleClearFilters() {
    setLoadState("loading");
    setSearchInput("");
    setDebouncedSearch("");
    setCategoryFilter("");
    setStatusFilter("all");
    setPage(1);
  }

  function handleCreated(product: AdminProduct) {
    setIsCreateOpen(false);
    router.push(`/admin/products/${product.id}`);
  }

  async function handleConfirmDeactivate() {
    if (!deactivatingProduct) return;
    await productsService.remove(deactivatingProduct.id);
    const targetName = deactivatingProduct.name;
    setDeactivatingProduct(null);
    setFeedback(`“${targetName}” se desactivó y dejó de mostrarse en la tienda.`);
    setLoadState("loading");
    setReloadKey((prev) => prev + 1);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Catálogo
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Productos
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Administra precios, costos, fotos y tallas de cada artículo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex h-10 w-fit items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Nuevo producto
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:max-w-xs">
            <label htmlFor="products-search" className="sr-only">
              Buscar producto
            </label>
            <input
              id="products-search"
              type="search"
              placeholder="Buscar por nombre..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="h-9 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
            />
          </div>

          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(event) => handleCategoryChange(event.target.value)}
            className="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
          >
            <option value="">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(event) =>
              handleStatusChange(event.target.value as StatusFilter)
            }
            className="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
          >
            <option value="all">Todos los estados</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
          </select>
        </div>

        {loadState === "ready" && (
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
            {meta.total} {meta.total === 1 ? "producto" : "productos"}
          </p>
        )}
      </div>

      {loadState === "loading" && <ProductsSkeleton />}

      {loadState === "error" && (
        <div role="alert" className="border border-border bg-surface p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
            Error de carga
          </p>
          <h2 className="mt-1.5 text-base font-semibold text-foreground">
            No pudimos cargar los productos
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

      {loadState === "ready" && products.length === 0 && (
        <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-foreground">
            {hasActiveFilters
              ? "Sin resultados con esos filtros"
              : "Todavía no hay productos"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Prueba cambiando la búsqueda o limpiando los filtros."
              : "Crea tu primer artículo para luego agregar fotos y tallas disponibles."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 text-xs font-medium text-foreground underline underline-offset-4"
            >
              Limpiar filtros
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90"
            >
              Crear primer producto
            </button>
          )}
        </div>
      )}

      {loadState === "ready" && products.length > 0 && (
        <>
          <div className="overflow-x-auto border-y border-border bg-surface">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border">
                  <th
                    scope="col"
                    className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-5"
                  >
                    Producto
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Categoría
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Venta
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Costo
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Margen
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
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((product) => {
                  const margin = calculateMargin(
                    product.basePrice,
                    product.costPrice
                  );
                  return (
                    <tr
                      key={product.id}
                      className="transition hover:bg-surface-muted/45"
                    >
                      <td className="px-4 py-3.5 sm:px-5">
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          /{product.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-muted-foreground">
                        {categoryNameById.get(product.categoryId) ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm font-medium tabular-nums text-foreground">
                        {formatPen(product.basePrice)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm tabular-nums text-muted-foreground">
                        {formatPen(product.costPrice)}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono text-xs tabular-nums ${
                          margin.profit < 0
                            ? "text-accent"
                            : "text-muted-foreground"
                        }`}
                      >
                        {formatPen(margin.profit)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-mono text-[11px] uppercase tracking-[0.08em] ${
                            product.isActive
                              ? "text-foreground"
                              : "text-muted-foreground/70"
                          }`}
                        >
                          {product.isActive ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right sm:px-5">
                        <div className="inline-flex items-center gap-4">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="text-xs font-medium text-foreground underline-offset-4 transition hover:underline"
                          >
                            Gestionar
                          </Link>
                          {product.isActive && (
                            <button
                              type="button"
                              onClick={() => setDeactivatingProduct(product)}
                              className="text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-accent hover:underline"
                            >
                              Desactivar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground">
                Página {meta.page} de {meta.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => {
                    setLoadState("loading");
                    setPage((prev) => Math.max(1, prev - 1));
                  }}
                  className="h-9 rounded-sm border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground transition hover:border-foreground disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => {
                    setLoadState("loading");
                    setPage((prev) => Math.min(meta.totalPages, prev + 1));
                  }}
                  className="h-9 rounded-sm border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground transition hover:border-foreground disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {isCreateOpen && (
        <ProductFormDialog
          categories={categories}
          onClose={() => setIsCreateOpen(false)}
          onCreated={handleCreated}
          onUnauthorized={clearSession}
        />
      )}

      {deactivatingProduct && (
        <ConfirmActionDialog
          key={deactivatingProduct.id}
          eyebrow="Ocultar del catálogo"
          title={`¿Desactivar “${deactivatingProduct.name}”?`}
          description="El producto dejará de mostrarse en la tienda pública, pero conservarás su historial de pedidos e inventario."
          confirmLabel="Desactivar"
          loadingLabel="Desactivando..."
          onConfirm={handleConfirmDeactivate}
          onClose={() => setDeactivatingProduct(null)}
          onUnauthorized={clearSession}
        />
      )}
    </div>
  );
}
