"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { categoriesService } from "@/features/categories/categories.service";
import type { ProductImage } from "@/features/products/types";
import { isApiError } from "@/lib/api/client";
import { formatPen } from "@/lib/format/currency";
import { useCart } from "../cart-provider";
import { storefrontService } from "../storefront.service";
import type { PublicProduct, PublicProductVariant } from "../types";

type LoadState = "loading" | "not-found" | "error" | "ready";

function DetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <div className="h-4 w-24 animate-pulse rounded-sm bg-surface-muted" />
      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        <div className="aspect-[4/5] animate-pulse bg-surface-muted lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5">
          <div className="h-4 w-24 animate-pulse rounded-sm bg-surface-muted" />
          <div className="h-9 w-3/4 animate-pulse rounded-sm bg-surface-muted" />
          <div className="h-6 w-28 animate-pulse rounded-sm bg-surface-muted" />
          <div className="mt-8 h-12 w-full animate-pulse rounded-sm bg-surface-muted" />
        </div>
      </div>
    </div>
  );
}

export function ProductDetailView() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const { addItem } = useCart();

  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [variants, setVariants] = useState<PublicProductVariant[]>([]);

  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();

    async function loadProduct() {
      try {
        const fetchedProduct = await storefrontService.getProductBySlug(
          slug,
          controller.signal
        );

        const [fetchedImages, fetchedVariants, categories] = await Promise.all([
          storefrontService.getProductImages(
            fetchedProduct.id,
            controller.signal
          ),
          storefrontService.getProductVariants(
            fetchedProduct.id,
            controller.signal
          ),
          categoriesService.getAll(controller.signal).catch(() => []),
        ]);

        if (controller.signal.aborted) return;

        const sortedImages = [...fetchedImages].sort((a, b) => {
          if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
          return a.sortOrder - b.sortOrder;
        });

        const firstInStock =
          fetchedVariants.find((variant) => variant.stock > 0) ??
          fetchedVariants[0];

        const matchedCategory = categories.find(
          (cat) => cat.id === fetchedProduct.categoryId
        );

        setProduct(fetchedProduct);
        setCategoryName(matchedCategory?.name ?? null);
        setImages(sortedImages);
        setActiveImageUrl(sortedImages[0]?.url ?? null);
        setVariants(fetchedVariants);
        setSelectedColor(firstInStock?.color ?? "");
        setSelectedVariantId(firstInStock?.id ?? "");
        setQuantity(1);
        setLoadState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error) && error.status === 404) {
          setLoadState("not-found");
          return;
        }
        setLoadError(
          error instanceof Error
            ? error.message
            : "No pudimos cargar este producto."
        );
        setLoadState("error");
      }
    }

    void loadProduct();
    return () => controller.abort();
  }, [slug, reloadKey]);

  const colors = useMemo(() => {
    const unique: string[] = [];
    for (const variant of variants) {
      if (!unique.includes(variant.color)) {
        unique.push(variant.color);
      }
    }
    return unique;
  }, [variants]);

  const sizesForSelectedColor = useMemo(() => {
    if (!selectedColor) return variants;
    return variants.filter((variant) => variant.color === selectedColor);
  }, [variants, selectedColor]);

  const selectedVariant = useMemo(
    () => variants.find((variant) => variant.id === selectedVariantId) ?? null,
    [variants, selectedVariantId]
  );

  function handleSelectColor(color: string) {
    setSelectedColor(color);
    const matching = variants.filter((variant) => variant.color === color);
    const nextVariant =
      matching.find((variant) => variant.stock > 0) ?? matching[0];
    setSelectedVariantId(nextVariant?.id ?? "");
    setQuantity(1);
  }

  function handleSelectVariant(variant: PublicProductVariant) {
    setSelectedVariantId(variant.id);
    setQuantity(1);
  }

  function handleAddToCart() {
    if (!product || !selectedVariant || selectedVariant.stock <= 0) return;
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      imageUrl: images[0]?.url ?? null,
      size: selectedVariant.size,
      color: selectedVariant.color,
      unitPrice: selectedVariant.effectivePrice,
      maxStock: selectedVariant.stock,
      quantity,
    });
  }

  if (loadState === "loading") {
    return <DetailSkeleton />;
  }

  if (loadState === "not-found") {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-20 text-center sm:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
          No disponible
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-foreground">
          No encontramos este producto
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Es posible que se haya agotado o ya no esté publicado en el catálogo.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90"
        >
          Volver al catálogo
        </Link>
      </div>
    );
  }

  if (loadState === "error" || !product) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-20 text-center sm:px-8">
        <p className="text-sm text-muted-foreground">
          {loadError ?? "No pudimos cargar el producto."}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoadState("loading");
            setReloadKey((prev) => prev + 1);
          }}
          className="mt-5 h-10 rounded-sm bg-foreground px-5 text-sm font-medium text-background"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const displayedPrice = selectedVariant
    ? selectedVariant.effectivePrice
    : product.basePrice;
  const maxPurchasable = selectedVariant
    ? Math.min(50, selectedVariant.stock)
    : 0;
  const isOutOfStock = !selectedVariant || selectedVariant.stock <= 0;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
        >
          <span aria-hidden="true">←</span>
          <span>Catálogo</span>
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-7">
          <div className="aspect-[4/5] w-full overflow-hidden border border-border bg-surface-muted">
            {activeImageUrl ? (
              <img
                src={activeImageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground">
                Kashio
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-3 sm:grid-cols-6">
              {images.map((image) => {
                const isSelected = activeImageUrl === image.url;
                return (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setActiveImageUrl(image.url)}
                    aria-label="Ver foto del producto"
                    aria-pressed={isSelected}
                    className={`aspect-[4/5] overflow-hidden border bg-surface-muted transition ${
                      isSelected
                        ? "border-foreground ring-1 ring-foreground"
                        : "border-border opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={image.url}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <section className="space-y-7 lg:sticky lg:top-24 lg:col-span-5">
          <div className="border-b border-border pb-6">
            {categoryName && (
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                {categoryName}
              </p>
            )}
            <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-3 font-mono text-xl tabular-nums text-foreground">
              {formatPen(displayedPrice)}
            </p>
            {product.description && (
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            )}
          </div>

          {variants.length === 0 ? (
            <p className="border-l-2 border-border-strong pl-4 text-sm text-muted-foreground">
              Por el momento no hay tallas disponibles para este artículo.
            </p>
          ) : (
            <div className="space-y-6">
              {colors.length > 0 && (
                <div className="space-y-2.5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Color:{" "}
                    <span className="text-foreground">{selectedColor}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((color) => {
                      const isSelected = color === selectedColor;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => handleSelectColor(color)}
                          aria-pressed={isSelected}
                          className={`h-9 rounded-sm border px-3.5 text-xs font-medium transition ${
                            isSelected
                              ? "border-foreground bg-foreground text-background"
                              : "border-border-strong bg-surface text-foreground hover:border-foreground"
                          }`}
                        >
                          {color}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Talla
                  </p>
                  {selectedVariant && (
                    <p
                      className={`font-mono text-[11px] ${
                        selectedVariant.stock <= 0
                          ? "text-accent"
                          : selectedVariant.stock <= 3
                            ? "text-accent"
                            : "text-muted-foreground"
                      }`}
                    >
                      {selectedVariant.stock <= 0
                        ? "Agotado"
                        : selectedVariant.stock <= 3
                          ? `Últimas ${selectedVariant.stock} unidades`
                          : `${selectedVariant.stock} disponibles`}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {sizesForSelectedColor.map((variant) => {
                    const isSelected = variant.id === selectedVariantId;
                    const soldOut = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => handleSelectVariant(variant)}
                        aria-pressed={isSelected}
                        className={`h-10 min-w-[3.25rem] rounded-sm border px-3 text-sm font-medium transition ${
                          isSelected
                            ? "border-foreground bg-foreground text-background"
                            : soldOut
                              ? "border-border bg-surface-muted/50 text-muted-foreground line-through hover:border-border-strong"
                              : "border-border-strong bg-surface text-foreground hover:border-foreground"
                        }`}
                      >
                        {variant.size}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-stretch gap-3">
                <div className="inline-flex h-12 items-center border border-border-strong bg-surface">
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity <= 1}
                    onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                    aria-label="Disminuir cantidad"
                    className="flex h-full w-10 items-center justify-center text-base text-foreground transition hover:bg-surface-muted disabled:opacity-35"
                  >
                    −
                  </button>
                  <span className="min-w-[2.5rem] text-center font-mono text-sm tabular-nums text-foreground">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity >= maxPurchasable}
                    onClick={() =>
                      setQuantity((prev) => Math.min(maxPurchasable, prev + 1))
                    }
                    aria-label="Aumentar cantidad"
                    className="flex h-full w-10 items-center justify-center text-base text-foreground transition hover:bg-surface-muted disabled:opacity-35"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                  className="flex h-12 flex-1 items-center justify-center rounded-sm bg-foreground px-6 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isOutOfStock ? "Agotado" : "Agregar a la bolsa"}
                </button>
              </div>
            </div>
          )}

          <dl className="divide-y divide-border border-y border-border text-xs">
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-muted-foreground">Recojo en tienda</dt>
              <dd className="font-medium text-foreground">Sin costo</dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-muted-foreground">Envío en Lima</dt>
              <dd className="font-medium text-foreground">
                Calculado al finalizar pedido
              </dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-muted-foreground">Medios de pago</dt>
              <dd className="font-medium text-foreground">
                Yape · Plin · Efectivo · Transf. · POS
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
