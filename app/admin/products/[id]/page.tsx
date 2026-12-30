import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGuard } from "@/features/auth/components/role-guard";
import { ProductDetailManager } from "@/features/products/components/product-detail-manager";

export const metadata: Metadata = {
  title: "Detalle de producto",
};

export const instant = false;

export default function ProductDetailPage() {
  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <Suspense
        fallback={
          <div className="h-64 animate-pulse border border-border bg-surface" />
        }
      >
        <ProductDetailManager />
      </Suspense>
    </RoleGuard>
  );
}
