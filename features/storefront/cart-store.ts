import type { CartItem } from "./types";

const CART_STORAGE_KEY = "kashio_cart_v1";
const EMPTY_CART: CartItem[] = [];

type Listener = () => void;

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;
const listeners = new Set<Listener>();

function isValidCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.variantId === "string" &&
    typeof item.productId === "string" &&
    typeof item.productSlug === "string" &&
    typeof item.productName === "string" &&
    (item.imageUrl === null || typeof item.imageUrl === "string") &&
    typeof item.size === "string" &&
    typeof item.color === "string" &&
    typeof item.unitPrice === "number" &&
    typeof item.maxStock === "number" &&
    typeof item.quantity === "number" &&
    item.quantity >= 1
  );
}

function readCartFromStorage(): CartItem[] {
  if (typeof window === "undefined") {
    return EMPTY_CART;
  }

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedItems;
    }

    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_CART;
      return cachedItems;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedItems = EMPTY_CART;
      return cachedItems;
    }

    cachedItems = parsed.filter(isValidCartItem);
    return cachedItems;
  } catch {
    return EMPTY_CART;
  }
}

function writeCartToStorage(nextItems: CartItem[]): void {
  if (typeof window === "undefined") return;

  try {
    const serialized = JSON.stringify(nextItems);
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedItems = nextItems;
  } catch {
    cachedItems = nextItems;
  }

  for (const listener of listeners) {
    listener();
  }
}

export const cartStore = {
  subscribe: (listener: Listener) => {
    listeners.add(listener);

    function handleStorage(event: StorageEvent) {
      if (event.key === CART_STORAGE_KEY || event.key === null) {
        cachedRaw = null;
        listener();
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorage);
    }

    return () => {
      listeners.delete(listener);
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handleStorage);
      }
    };
  },

  getSnapshot: () => readCartFromStorage(),

  getServerSnapshot: () => EMPTY_CART,

  addItem: (item: CartItem) => {
    const current = readCartFromStorage();
    const existingIndex = current.findIndex(
      (entry) => entry.variantId === item.variantId
    );

    if (existingIndex >= 0) {
      const existing = current[existingIndex];
      const nextQty = Math.min(
        item.maxStock,
        Math.min(50, existing.quantity + item.quantity)
      );
      const updated = current.map((entry, index) =>
        index === existingIndex
          ? {
              ...entry,
              quantity: nextQty,
              maxStock: item.maxStock,
              unitPrice: item.unitPrice,
              imageUrl: item.imageUrl ?? entry.imageUrl,
            }
          : entry
      );
      writeCartToStorage(updated);
      return;
    }

    const safeQty = Math.max(1, Math.min(item.maxStock, Math.min(50, item.quantity)));
    writeCartToStorage([...current, { ...item, quantity: safeQty }]);
  },

  updateQuantity: (variantId: string, quantity: number) => {
    const current = readCartFromStorage();
    if (quantity <= 0) {
      writeCartToStorage(current.filter((entry) => entry.variantId !== variantId));
      return;
    }

    const updated = current.map((entry) =>
      entry.variantId === variantId
        ? {
            ...entry,
            quantity: Math.min(entry.maxStock, Math.min(50, Math.floor(quantity))),
          }
        : entry
    );
    writeCartToStorage(updated);
  },

  removeItem: (variantId: string) => {
    const current = readCartFromStorage();
    writeCartToStorage(current.filter((entry) => entry.variantId !== variantId));
  },

  clear: () => {
    writeCartToStorage(EMPTY_CART);
  },
};
