"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { categoriesService } from "@/features/categories/categories.service";
import type { Category } from "@/features/categories/types";
import { isApiError } from "@/lib/api/client";
import { productsService } from "../products.service";
import type { AdminProduct, AdminProductVariant, ProductImage } from "../types";
import { ConfirmActionDialog } from "./confirm-action-dialog";
import { ProductForm } from "./product-form";
import { ProductImagesPanel } from "./product-images-panel";
import { ProductVariantsPanel } from "./product-variants-panel";

type DetailTab = "details" | "images" | "variants";
type LoadState = "loading" | "error" | "not-found" | "ready";

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Cargando producto" className="space-y-6">
      <div className="h-4 w-28 animate-pulse rounded-sm bg-surface-muted" />
      <div className="space-y-2 border-b border-border pb-6">
        <div className="h-8 w-64 animate-pulse rounded-sm bg-surface-muted" />
        <div className="h-4 w-40 animate-pulse rounded-sm bg-surface-muted" />
      </div>
      <div className="h-64 animate-pulse border border-border bg-surface" />
      <span className="sr-only">Cargando producto...</span>
    </div>
  );
}

export function ProductDetailManager() {
  const params = useParams<{ id: string }>();
  const productId = params?.id ?? "";
  const { clearSession } = useAuth();

  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [variants, setVariants] = useState<AdminProductVariant[]>([]);

  const [activeTab, setActiveTab] = useState<DetailTab>("details");
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);

  useEffect(() => {
    if (!productId) return;
    const controller = new AbortController();

    async function loadDetail() {
      try {
        const [productData, categoriesData, imagesData, variantsData] =
          await Promise.all([
            productsService.getAdminById(productId, controller.signal),
            categoriesService.getAll(controller.signal),
            productsService.getImages(productId, controller.signal),
            productsService.getAdminVariants(productId, controller.signal),
          ]);

        if (controller.signal.aborted) return;
        setProduct(productData);
        setCategories(categoriesData);
        setImages(imagesData);
        setVariants(variantsData);
        setLoadState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isApiError(error)) {
          if (error.isUnauthorized) {
            clearSession();
            return;
          }
          if (error.status === 404) {
            setLoadState("not-found");
            return;
          }
          setLoadError(error.message);
        } else {
          setLoadError("No pudimos cargar el producto.");
        }
        setLoadState("error");
      }
    }

    void loadDetail();
    return () => controller.abort();
  }, [productId, reloadKey, clearSession]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  function refreshData() {
    setReloadKey((prev) => prev + 1);
  }

  async function handleConfirmDeactivate() {
    if (!product) return;
    await productsService.remove(product.id);
    setIsDeactivateOpen(false);
    setFeedback(`“${product.name}” se desactivó y dejó de mostrarse en la tienda.`);
    refreshData();
  }

  if (loadState === "loading") {
    return <DetailSkeleton />;
  }

  if (loadState === "not-found") {
    return (
      <div className="border border-border bg-surface p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          No encontrado
        </p>
        <h1 className="mt-2 text-xl font-semibold text-foreground">
          Este producto no existe
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Es posible que el enlace esté incompleto o haya cambiado.
        </p>
        <Link
          href="/admin/products"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90"
        >
          Volver a productos
        </Link>
      </div>
    );
  }

  if (loadState === "error" || !product) {
    return (
      <div role="alert" className="border border-border bg-surface p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          Error de carga
        </p>
        <h1 className="mt-2 text-lg font-semibold text-foreground">
          No pudimos cargar el producto
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {loadError ?? "Intenta nuevamente en unos segundos."}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoadState("loading");
            refreshData();
          }}
          className="mt-5 inline-flex h-9 items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const tabs: { id: DetailTab; label: string }[] = [
    { id: "details", label: "Datos" },
    { id: "images", label: `Fotos (${images.length})` },
    { id: "variants", label: `Tallas y variantes (${variants.length})` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
        >
          <span aria-hidden="true">←</span>
          <span>Volver a productos</span>
        </Link>
      </div>

      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            {product.isActive ? "Activo en tienda" : "Inactivo en tienda"}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            /{product.slug}
          </p>
        </div>

        {product.isActive && (
          <button
            type="button"
            onClick={() => setIsDeactivateOpen(true)}
            className="h-9 w-fit rounded-sm border border-border-strong bg-surface px-3.5 text-xs font-medium text-muted-foreground transition hover:border-accent hover:text-accent"
          >
            Desactivar producto
          </button>
        )}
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

      <div
        role="tablist"
        aria-label="Secciones del producto"
        className="flex gap-6 overflow-x-auto border-b border-border"
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`relative shrink-0 pb-3 text-sm font-medium transition ${
                isSelected
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                />
              )}
            </button>
          );
        })}
      </div>

      {activeTab === "details" && (
        <div className="max-w-2xl border border-border bg-surface p-6">
          <ProductForm
            key={product.updatedAt}
            mode="edit"
            product={product}
            categories={categories}
            submitLabel="Guardar cambios"
            onSaved={(updated) => {
              setProduct(updated);
              setFeedback("Cambios del producto guardados.");
            }}
            onUnauthorized={clearSession}
          />
        </div>
      )}

      {activeTab === "images" && (
        <ProductImagesPanel
          productId={product.id}
          images={images}
          onImagesChanged={refreshData}
          onFeedback={setFeedback}
          onUnauthorized={clearSession}
        />
      )}

      {activeTab === "variants" && (
        <ProductVariantsPanel
          productId={product.id}
          productName={product.name}
          basePrice={product.basePrice}
          variants={variants}
          onVariantsChanged={refreshData}
          onFeedback={setFeedback}
          onUnauthorized={clearSession}
        />
      )}

      {isDeactivateOpen && (
        <ConfirmActionDialog
          key={product.id}
          eyebrow="Ocultar del catálogo"
          title={`¿Desactivar “${product.name}”?`}
          description="El producto dejará de mostrarse en la tienda pública, pero conservarás su historial de pedidos e inventario."
          confirmLabel="Desactivar"
          loadingLabel="Desactivando..."
          onConfirm={handleConfirmDeactivate}
          onClose={() => setIsDeactivateOpen(false)}
          onUnauthorized={clearSession}
        />
      )}
    </div>
  );
}
