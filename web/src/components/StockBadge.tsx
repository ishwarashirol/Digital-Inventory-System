"use client";

import React from "react";
import { getStockStatus } from "@/lib/format";

export function StockBadge({
  availableQuantity,
  minimumStockLevel,
}: {
  availableQuantity: number;
  minimumStockLevel: number;
}) {
  const status = getStockStatus(availableQuantity, minimumStockLevel);

  if (status === "OUT_OF_STOCK") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/35 bg-red-500/15 px-2.5 py-0.5 text-xs font-semibold text-red-300">
        Out of Stock
      </span>
    );
  }
  if (status === "LOW_STOCK") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
        Low Stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
      In Stock
    </span>
  );
}
