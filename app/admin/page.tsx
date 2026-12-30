import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const metadata: Metadata = {
  title: "Resumen",
};

export const instant = false;

export default function AdminDashboardPage() {
  return <AdminDashboard />;
}
