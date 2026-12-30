import type { Metadata } from "next";
import { RoleGuard } from "@/features/auth/components/role-guard";
import { CategoriesManager } from "@/features/categories/components/categories-manager";

export const metadata: Metadata = {
  title: "Categorías",
};

export const instant = false;

export default function CategoriesPage() {
  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <CategoriesManager />
    </RoleGuard>
  );
}
