import { PaymentMethod, StockStatus } from "@/types/inventory";

export function getStockStatus(availableQuantity: number, minimumStockLevel: number): StockStatus {
  if (availableQuantity <= 0) return "OUT_OF_STOCK";
  if (availableQuantity <= minimumStockLevel) return "LOW_STOCK";
  return "IN_STOCK";
}

export function formatMoney(amount: number, currencySymbol = "₹"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currencySymbol}${safe.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateOnly(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function paymentMethodLabel(pm: PaymentMethod | string): string {
  switch (pm) {
    case "UPI":
      return "UPI";
    case "CARD":
      return "Card";
    default:
      return "Cash";
  }
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}
