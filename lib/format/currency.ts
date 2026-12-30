const penCurrencyFormatter = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPen(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "S/ 0.00";
  }
  return penCurrencyFormatter.format(amount);
}
