import type { Metadata } from "next";
import { InventoryManager } from "@/features/inventory/components/inventory-manager";

export const metadata: Metadata = {
  title: "Inventario",
};

export const instant = false;

export default function InventoryPage() {
  return <InventoryManager />;
}
