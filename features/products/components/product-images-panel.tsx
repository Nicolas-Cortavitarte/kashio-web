"use client";

import { useState, type FormEvent } from "react";
import { isApiError } from "@/lib/api/client";
import { productsService } from "../products.service";
import type { ProductImage } from "../types";
import { isValidHttpsUrl } from "../utils/product-helpers";
import { ConfirmActionDialog } from "./confirm-action-dialog";

interface ProductImagesPanelProps {
  productId: string;
  images: ProductImage[];
  onImagesChanged: () => void;
  onFeedback: (message: string) => void;
  onUnauthorized: () => void;
}

function ImageTile({
  image,
  isBusy,
  onSetPrimary,
  onDelete,
}: {
  image: ProductImage;
  isBusy: boolean;
  onSetPrimary: (image: ProductImage) => void;
  onDelete: (image: ProductImage) => void;
}) {
  const [hasLoadError, setHasLoadError] = useState(false);

  return (
    <article className="flex flex-col border border-border bg-surface">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-muted">
        {hasLoadError ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Vista previa no disponible
            </p>
            <p className="mt-1 break-all text-[11px] text-muted-foreground/80">
              {image.url}
            </p>
          </div>
        ) : (
          <img
            src={image.url}
            alt={image.isPrimary ? "Foto principal del producto" : "Foto del producto"}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setHasLoadError(true)}
            className="h-full w-full object-cover"
          />
        )}

        {image.isPrimary && (
          <span className="absolute left-2.5 top-2.5 bg-foreground px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-background">
            Principal
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="font-mono tabular-nums">Orden {image.sortOrder}</span>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
          {image.isPrimary ? (
            <span className="text-xs text-muted-foreground">Portada actual</span>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onSetPrimary(image)}
              className="text-xs font-medium text-foreground underline-offset-4 transition hover:underline disabled:opacity-50"
            >
              Hacer principal
            </button>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onDelete(image)}
            className="text-xs font-medium text-muted-foreground underline-offset-4 transition hover:text-accent hover:underline disabled:opacity-50"
          >
            Quitar
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductImagesPanel({
  productId,
  images,
  onImagesChanged,
  onFeedback,
  onUnauthorized,
}: ProductImagesPanelProps) {
  const [url, setUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(String(images.length));
  const [isPrimary, setIsPrimary] = useState(images.length === 0);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyImageId, setBusyImageId] = useState<string | null>(null);
  const [deletingImage, setDeletingImage] = useState<ProductImage | null>(null);

  const sortedImages = [...images].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });

  async function handleAddImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setUrlError(null);
    setSubmitError(null);

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setUrlError("Pega el enlace de la imagen.");
      return;
    }
    if (!isValidHttpsUrl(trimmedUrl)) {
      setUrlError("El enlace debe ser seguro y empezar con https://");
      return;
    }
    if (trimmedUrl.length > 500) {
      setUrlError("El enlace es demasiado largo (máximo 500 caracteres).");
      return;
    }

    const parsedOrder = Number(sortOrder);
    const validOrder =
      Number.isFinite(parsedOrder) && parsedOrder >= 0
        ? Math.floor(parsedOrder)
        : 0;

    setIsSubmitting(true);
    try {
      await productsService.createImage(productId, {
        url: trimmedUrl,
        sortOrder: validOrder,
        isPrimary,
      });
      setUrl("");
      setSortOrder(String(images.length + 1));
      setIsPrimary(false);
      onFeedback("Imagen añadida al producto.");
      onImagesChanged();
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        setSubmitError(error.message);
      } else {
        setSubmitError("No pudimos añadir la imagen. Intenta nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSetPrimary(image: ProductImage) {
    setBusyImageId(image.id);
    setSubmitError(null);
    try {
      await productsService.updateImage(productId, image.id, {
        isPrimary: true,
      });
      onFeedback("Foto principal actualizada.");
      onImagesChanged();
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        setSubmitError(error.message);
      } else {
        setSubmitError("No pudimos actualizar la foto principal.");
      }
    } finally {
      setBusyImageId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingImage) return;
    await productsService.removeImage(productId, deletingImage.id);
    setDeletingImage(null);
    onFeedback("Imagen eliminada.");
    onImagesChanged();
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleAddImage}
        noValidate
        className="space-y-4 border border-border bg-surface p-5"
      >
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Agregar foto
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Usa enlaces directos seguros que empiecen con{" "}
            <span className="font-mono text-foreground">https://</span>.
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
          >
            {submitError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-12 sm:items-start">
          <div className="space-y-1.5 sm:col-span-8">
            <label
              htmlFor="product-image-url"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Enlace de imagen
            </label>
            <input
              id="product-image-url"
              type="url"
              placeholder="https://..."
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                if (urlError) setUrlError(null);
              }}
              disabled={isSubmitting}
              aria-invalid={Boolean(urlError)}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {urlError && (
              <p className="text-xs text-red-700 dark:text-red-400">
                {urlError}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="product-image-order"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Orden
            </label>
            <input
              id="product-image-order"
              type="number"
              min="0"
              step="1"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              disabled={isSubmitting}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-foreground outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
          </div>

          <div className="sm:col-span-2 sm:pt-6">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 w-full items-center justify-center rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Añadiendo..." : "Añadir"}
            </button>
          </div>
        </div>

        <label className="flex w-fit cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={isPrimary}
            onChange={(event) => setIsPrimary(event.target.checked)}
            disabled={isSubmitting}
            className="h-4 w-4 rounded-sm border-border-strong accent-foreground"
          />
          <span className="text-xs text-foreground">
            Usar como foto principal
          </span>
        </label>
      </form>

      {sortedImages.length === 0 ? (
        <div className="border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
          <h3 className="text-sm font-semibold text-foreground">
            Aún no hay fotos para este producto
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Agrega al menos una foto principal para que destaque en el catálogo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {sortedImages.map((image) => (
            <ImageTile
              key={`${image.id}-${image.url}`}
              image={image}
              isBusy={busyImageId === image.id}
              onSetPrimary={(target) => void handleSetPrimary(target)}
              onDelete={(target) => setDeletingImage(target)}
            />
          ))}
        </div>
      )}

      {deletingImage && (
        <ConfirmActionDialog
          key={deletingImage.id}
          eyebrow="Quitar foto"
          title="¿Eliminar esta imagen?"
          description="La foto se quitará de la galería de este producto."
          confirmLabel="Eliminar"
          loadingLabel="Eliminando..."
          onConfirm={handleConfirmDelete}
          onClose={() => setDeletingImage(null)}
          onUnauthorized={onUnauthorized}
        />
      )}
    </div>
  );
}
