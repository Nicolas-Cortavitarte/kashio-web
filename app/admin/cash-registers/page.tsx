import type { Metadata } from "next";
import { CashRegistersManager } from "@/features/cash-registers/components/cash-registers-manager";

export const metadata: Metadata = {
  title: "Caja",
};

export const instant = false;

export default function CashRegistersPage() {
  return <CashRegistersManager />;
}
