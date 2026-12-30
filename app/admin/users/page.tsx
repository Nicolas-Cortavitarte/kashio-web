import type { Metadata } from "next";
import { RoleGuard } from "@/features/auth/components/role-guard";
import { UsersManager } from "@/features/users/components/users-manager";

export const metadata: Metadata = {
  title: "Equipo",
};

export const instant = false;

export default function UsersPage() {
  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <UsersManager />
    </RoleGuard>
  );
}
