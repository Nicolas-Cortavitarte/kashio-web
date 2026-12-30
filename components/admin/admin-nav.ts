import type { UserRole } from "@/features/auth/types";

export type AdminNavIcon =
  | "dashboard"
  | "orders"
  | "cash"
  | "inventory"
  | "products"
  | "categories"
  | "users";

export type AdminNavGroup = "operation" | "catalog";

export interface AdminNavItem {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: AdminNavIcon;
  group: AdminNavGroup;
  roles: readonly UserRole[];
  implemented: boolean;
}

export const ADMIN_NAV_GROUP_LABELS: Record<AdminNavGroup, string> = {
  operation: "Operación",
  catalog: "Catálogo",
};

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    id: "dashboard",
    label: "Inicio",
    description: "Vista general del panel.",
    href: "/admin",
    icon: "dashboard",
    group: "operation",
    roles: ["ADMIN", "SELLER"],
    implemented: true,
  },
  {
    id: "orders",
    label: "Pedidos",
    description: "Confirmar, entregar o anular compras.",
    href: "/admin/orders",
    icon: "orders",
    group: "operation",
    roles: ["ADMIN", "SELLER"],
    implemented: false,
  },
  {
    id: "cash-registers",
    label: "Caja",
    description: "Apertura, cierre y cuadre diario por medio de pago.",
    href: "/admin/cash-registers",
    icon: "cash",
    group: "operation",
    roles: ["ADMIN", "SELLER"],
    implemented: false,
  },
  {
    id: "inventory",
    label: "Inventario",
    description: "Stock bajo, entradas, salidas y ajustes.",
    href: "/admin/inventory",
    icon: "inventory",
    group: "operation",
    roles: ["ADMIN", "SELLER"],
    implemented: false,
  },
  {
    id: "products",
    label: "Productos",
    description: "Prendas, zapatillas, fotos y variantes por talla.",
    href: "/admin/products",
    icon: "products",
    group: "catalog",
    roles: ["ADMIN"],
    implemented: false,
  },
  {
    id: "categories",
    label: "Categorías",
    description: "Secciones y colecciones visibles en la tienda.",
    href: "/admin/categories",
    icon: "categories",
    group: "catalog",
    roles: ["ADMIN"],
    implemented: false,
  },
  {
    id: "users",
    label: "Equipo",
    description: "Cuentas de administradores y vendedores.",
    href: "/admin/users",
    icon: "users",
    group: "catalog",
    roles: ["ADMIN"],
    implemented: false,
  },
] as const;

export function getAdminNavItemsForRole(role: UserRole): AdminNavItem[] {
  return ADMIN_NAV_ITEMS.filter((item) => item.roles.includes(role));
}
