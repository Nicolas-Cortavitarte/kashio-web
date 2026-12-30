import type { Metadata } from "next";
import { OrdersManager } from "@/features/orders/components/orders-manager";

export const metadata: Metadata = {
  title: "Pedidos",
};

export const instant = false;

export default function OrdersPage() {
  return <OrdersManager />;
}
