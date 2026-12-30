import type { Metadata } from "next";
import { RoleGuard } from "@/features/auth/components/role-guard";
import { ProductsManager } from "@/features/products/components/products-manager";

export const metadata: Metadata = {
  title: "Productos",
};

export const instant = false;

export default function ProductsPage() {
  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <ProductsManager />
    </RoleGuard>
  );
}
