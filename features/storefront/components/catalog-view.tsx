"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ProductPhoto } from "@/components/ui/product-photo";
import { categoriesService } from "@/features/categories/categories.service";
import type { Category } from "@/features/categories/types";
import type { PaginationMeta } from "@/lib/api/types";
import { formatPen } from "@/lib/format/currency";
import { useCart } from "../cart-provider";
import { storefrontService } from "../storefront.service";
import type { PublicProductWithImage } from "../types";

type LoadState = "loading" | "error" | "ready";

const PAGE_LIMIT = 12;

function ProductGridSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando catálogo"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col border border-border bg-surface"
        >
          <div className="aspect-[4/5] w-full animate-pulse bg-surface-muted" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-20 animate-pulse rounded-sm bg-surface-muted" />
            <div className="h-4 w-3/4 animate-pulse rounded-sm bg-surface-muted" />
            <div className="flex gap-1.5">
              <div className="h-6 w-10 animate-pulse rounded-sm bg-surface-muted" />
              <div className="h-6 w-10 animate-pulse rounded-sm bg-surface-muted" />
            </div>
            <div className="h-6 w-24 animate-pulse rounded-sm bg-surface-muted" />
            <div className="h-10 w-full animate-pulse rounded-sm bg-surface-muted" />
          </div>
        </div>
      ))}
      <span className="sr-only">Cargando catálogo...</span>
    </div>
  );
}

function ProductCard({
  product,
  categoryName,
}: {
  product: PublicProductWithImage;
  categoryName?: string;
}) {
  const { addItem } = useCart();

  const defaultVariant = useMemo(
    () =>
      product.variants.find((variant) => variant.stock > 0) ??
      product.variants[0] ??
      null,
    [product.variants]
  );

  const [selectedVariantId, setSelectedVariantId] = useState(
    defaultVariant?.id ?? ""
  );

  const selectedVariant = useMemo(
    () =>
      product.variants.find((variant) => variant.id === selectedVariantId) ??
      defaultVariant,
    [product.variants, selectedVariantId, defaultVariant]
  );

  const visibleVariants = product.variants.slice(0, 4);
  const remainingCount = Math.max(0, product.variants.length - 4);
  const displayedPrice = selectedVariant
    ? selectedVariant.effectivePrice
    : product.basePrice;
  const isOutOfStock = !selectedVariant || selectedVariant.stock <= 0;

  function handleAddToBag() {
    if (!selectedVariant || selectedVariant.stock <= 0) return;

    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      imageUrl: product.primaryImageUrl,
      size: selectedVariant.size,
      color: selectedVariant.color,
      unitPrice: selectedVariant.effectivePrice,
      maxStock: selectedVariant.stock,
      quantity: 1,
    });
  }

  return (
    <article className="group flex flex-col border border-border bg-surface transition hover:border-border-strong">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/5] w-full overflow-hidden border-b border-border bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        <ProductPhoto
          src={product.primaryImageUrl}
          alt={product.name}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {categoryName ?? "Kashio"}
          </p>
          {selectedVariant && selectedVariant.stock > 0 && selectedVariant.stock <= 3 && (
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-accent">
              Últimas {selectedVariant.stock}
            </span>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug text-foreground underline-offset-4 hover:underline"
        >
          {product.name}
        </Link>

        <div className="mt-3 flex min-h-[1.75rem] flex-wrap items-center gap-1.5">
          {visibleVariants.length > 0 ? (
            <>
              {visibleVariants.map((variant) => {
                const isSelected = selectedVariant?.id === variant.id;
                const soldOut = variant.stock <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    aria-pressed={isSelected}
                    title={`${variant.size} · ${variant.color}`}
                    className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium transition ${
                      isSelected
                        ? "border-foreground bg-foreground text-background"
                        : soldOut
                          ? "border-border bg-surface-muted/50 text-muted-foreground line-through"
                          : "border-border bg-surface-muted text-foreground hover:border-foreground"
                    }`}
                  >
                    {variant.size}
                  </button>
                );
              })}
              {remainingCount > 0 && (
                <Link
                  href={`/products/${product.slug}`}
                  className="px-1 font-mono text-[10px] text-muted-foreground hover:text-foreground"
                >
                  +{remainingCount}
                </Link>
              )}
            </>
          ) : (
            <span className="rounded-sm border border-border bg-surface-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              Sin tallas
            </span>
          )}
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
              {formatPen(displayedPrice)}
            </p>
            {selectedVariant && (
              <p className="truncate text-[11px] text-muted-foreground">
                {selectedVariant.color}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToBag}
            className="mt-3 flex h-10 w-full items-center justify-center rounded-sm bg-foreground px-4 text-xs font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted-foreground"
          >
            {isOutOfStock ? "Agotado" : "Agregar a la bolsa"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function CatalogView() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<PublicProductWithImage[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });

  const [selectedCategorySlug, setSelectedCategorySlug] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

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
        const response = await storefrontService.getProducts(
          {
            page,
            limit: PAGE_LIMIT,
            search: debouncedSearch || undefined,
            categorySlug: selectedCategorySlug || undefined,
          },
          controller.signal
        );

        const enriched = await Promise.all(
          response.data.map(async (product): Promise<PublicProductWithImage> => {
            const [imagesResult, variantsResult] = await Promise.allSettled([
              storefrontService.getProductImages(product.id, controller.signal),
              storefrontService.getProductVariants(
                product.id,
                controller.signal
              ),
            ]);

            const images =
              imagesResult.status === "fulfilled" ? imagesResult.value : [];
            const variants =
              variantsResult.status === "fulfilled" ? variantsResult.value : [];

            const primary =
              images.find((img) => img.isPrimary) ??
              [...images].sort((a, b) => a.sortOrder - b.sortOrder)[0];

            return {
              ...product,
              primaryImageUrl: primary?.url ?? null,
              variants,
            };
          })
        );

        if (controller.signal.aborted) return;
        setProducts(enriched);
        setMeta(response.meta);
        setLoadState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "No pudimos cargar el catálogo."
        );
        setLoadState("error");
      }
    }

    void loadProducts();
    return () => controller.abort();
  }, [page, debouncedSearch, selectedCategorySlug, reloadKey]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categories]);

  const hasFilters = Boolean(debouncedSearch || selectedCategorySlug);

  function selectCategory(slug: string) {
    if (slug === selectedCategorySlug) return;
    setLoadState("loading");
    setSelectedCategorySlug(slug);
    setPage(1);
  }

  function clearFilters() {
    setLoadState("loading");
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedCategorySlug("");
    setPage(1);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <section className="border-b border-border pb-8 sm:pb-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
              Lima, Perú
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-5xl">
              Ropa y zapatillas
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Elige tu talla, separa tu pedido en minutos y recógelo en tienda o
              pídelo con delivery en Lima.
            </p>
          </div>

          <div className="w-full md:max-w-xs">
            <label htmlFor="catalog-search" className="sr-only">
              Buscar en el catálogo
            </label>
            <input
              id="catalog-search"
              type="search"
              placeholder="Buscar prenda o zapatilla..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground"
            />
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between gap-4 border-b border-border">
        <nav
          aria-label="Filtrar por categoría"
          className="flex gap-6 overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => selectCategory("")}
            className={`relative shrink-0 py-3.5 text-xs font-medium uppercase tracking-[0.1em] transition ${
              selectedCategorySlug === ""
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Todo
            {selectedCategorySlug === "" && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
              />
            )}
          </button>

          {categories.map((category) => {
            const isSelected = selectedCategorySlug === category.slug;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => selectCategory(category.slug)}
                className={`relative shrink-0 py-3.5 text-xs font-medium uppercase tracking-[0.1em] transition ${
                  isSelected
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {category.name}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {loadState === "ready" && (
          <p className="hidden shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums text-muted-foreground sm:block">
            {meta.total} {meta.total === 1 ? "artículo" : "artículos"}
          </p>
        )}
      </div>

      <div className="pt-8 sm:pt-10">
        {loadState === "loading" && <ProductGridSkeleton />}

        {loadState === "error" && (
          <div role="alert" className="border border-border bg-surface p-8 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              Sin conexión
            </p>
            <h2 className="mt-2 text-base font-semibold text-foreground">
              No pudimos mostrar el catálogo
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {loadError ?? "Intenta nuevamente en unos segundos."}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoadState("loading");
                setReloadKey((prev) => prev + 1);
              }}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90"
            >
              Reintentar
            </button>
          </div>
        )}

        {loadState === "ready" && products.length === 0 && (
          <div className="border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
            <h2 className="text-base font-semibold text-foreground">
              {hasFilters
                ? "No encontramos productos con esa búsqueda"
                : "Estamos preparando la colección"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Prueba con otro nombre o vuelve a ver toda la colección."
                : "Vuelve pronto para descubrir nuestras próximas prendas y zapatillas."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 text-xs font-medium text-foreground underline underline-offset-4"
              >
                Ver todo el catálogo
              </button>
            )}
          </div>
        )}

        {loadState === "ready" && products.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={categoryNameById.get(product.categoryId)}
                />
              ))}
            </div>

            {meta.totalPages > 1 && (
              <div className="mt-12 flex items-center justify-between border-t border-border pt-6">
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
                    className="h-9 rounded-sm border border-border-strong bg-surface px-4 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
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
                    className="h-9 rounded-sm border border-border-strong bg-surface px-4 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
