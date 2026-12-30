export function slugifyProductName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function isValidHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function calculateMargin(
  basePrice: number,
  costPrice: number
): { profit: number; percent: number | null } {
  const profit = basePrice - costPrice;
  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    return { profit: 0, percent: null };
  }
  return {
    profit,
    percent: (profit / basePrice) * 100,
  };
}

function normalizeToken(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .trim();
}

export function generateVariantSku(
  productName: string,
  size: string,
  color: string
): string {
  const productWords = normalizeToken(productName)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word.slice(0, 3));

  const sizeToken = normalizeToken(size).replace(/\s+/g, "").slice(0, 6);
  const colorToken = normalizeToken(color).replace(/\s+/g, "").slice(0, 4);

  const parts = [...productWords];
  if (sizeToken) parts.push(sizeToken);
  if (colorToken) parts.push(colorToken);

  return parts.join("-").slice(0, 60);
}
