import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductDetailView } from "@/features/storefront/components/product-detail-view";

export const metadata: Metadata = {
  title: "Producto",
};

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
          <div className="aspect-[4/5] max-w-xl animate-pulse bg-surface-muted" />
        </div>
      }
    >
      <ProductDetailView />
    </Suspense>
  );
}
