"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BellRing, CheckCircle2, Plus, XOctagon } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { StockBadge } from "@/components/StockBadge";
import { useToast } from "@/components/ToastProvider";
import { ProductDTO } from "@/types/inventory";

export default function AlertsPage() {
  const { showToast } = useToast();
  const [alerts, setAlerts] = useState<ProductDTO[]>([]);
  const [restockAmounts, setRestockAmounts] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/products?stockFilter=ALERT");
      const data = await res.json();
      const list: ProductDTO[] = (data.products ?? []).sort(
        (a: ProductDTO, b: ProductDTO) => a.availableQuantity - b.availableQuantity
      );
      setAlerts(list);
      const initial: Record<number, string> = {};
      for (const p of list) {
        initial[p.id] = restockAmounts[p.id] ?? "15";
      }
      setRestockAmounts(initial);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const outOfStockCount = alerts.filter((p) => p.availableQuantity <= 0).length;
  const lowStockCount = alerts.filter(
    (p) => p.availableQuantity > 0 && p.availableQuantity <= p.minimumStockLevel
  ).length;

  const handleRestock = async (product: ProductDTO) => {
    const qty = Number(restockAmounts[product.id] ?? "0");
    if (!Number.isInteger(qty) || qty <= 0) {
      showToast("Restock quantity must be at least 1.", "error");
      return;
    }

    const res = await fetch(`/api/products/${product.id}/stock`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta: qty }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to restock product.", "error");
      return;
    }
    showToast(
      `Added ${qty} units to '${product.name}'. New stock: ${data.availableQuantity}.`,
      "success"
    );
    loadAlerts();
  };

  return (
    <AppShell
      title="Low Stock Alerts"
      subtitle="Automatic warnings for depleted and critical inventory levels"
    >
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Out of Stock (0 Units)"
          value={outOfStockCount}
          icon={<XOctagon className="h-5 w-5" />}
          accent="red"
        />
        <KpiCard
          label="Low Stock Warnings"
          value={lowStockCount}
          icon={<AlertTriangle className="h-5 w-5" />}
          accent="amber"
        />
        <KpiCard
          label="Total Items Needing Attention"
          value={alerts.length}
          icon={<BellRing className="h-5 w-5" />}
          accent="blue"
        />
      </div>

      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-blue-500/20 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-100">
            Products At or Below Minimum Stock Level
          </h2>
          <Link href="/inventory" className="btn-secondary-navy px-3 py-1.5 text-xs">
            Open Full Inventory
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy-950/75 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Product ID</th>
                <th className="px-4 py-3.5">Product Name</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5 text-right">Available</th>
                <th className="px-4 py-3.5 text-right">Min Level</th>
                <th className="px-4 py-3.5 text-right">Shortage</th>
                <th className="px-4 py-3.5">Severity</th>
                <th className="px-4 py-3.5 text-right">Quick Restock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-500/10">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Checking stock alerts...
                  </td>
                </tr>
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-emerald-400">
                    <CheckCircle2 className="mx-auto mb-2 h-8 w-8" />
                    <p className="font-semibold">
                      All clear! Every product is above its minimum stock threshold.
                    </p>
                  </td>
                </tr>
              ) : (
                alerts.map((p) => (
                  <tr
                    key={p.id}
                    className={
                      p.availableQuantity <= 0 ? "bg-red-500/10" : "bg-amber-500/5"
                    }
                  >
                    <td className="px-4 py-3.5">
                      <code className="text-xs text-cyan-300">{p.productCode}</code>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-100">{p.name}</td>
                    <td className="px-4 py-3.5 text-slate-400">{p.category.name}</td>
                    <td
                      className={`tabular-nums px-4 py-3.5 text-right text-base font-bold ${
                        p.availableQuantity <= 0 ? "text-red-400" : "text-amber-400"
                      }`}
                    >
                      {p.availableQuantity}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-slate-300">
                      {p.minimumStockLevel}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-slate-400">
                      {Math.max(1, p.minimumStockLevel - p.availableQuantity + 1)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StockBadge
                        availableQuantity={p.availableQuantity}
                        minimumStockLevel={p.minimumStockLevel}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          value={restockAmounts[p.id] ?? "15"}
                          onChange={(e) =>
                            setRestockAmounts((prev) => ({
                              ...prev,
                              [p.id]: e.target.value,
                            }))
                          }
                          className="input-navy w-20 py-1.5 text-center text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleRestock(p)}
                          className="btn-primary-glow px-3 py-1.5 text-xs"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Restock</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
