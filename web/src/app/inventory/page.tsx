"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Layers, PackageCheck, Search, SlidersHorizontal, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { Modal } from "@/components/Modal";
import { StockBadge } from "@/components/StockBadge";
import { useToast } from "@/components/ToastProvider";
import { formatMoney } from "@/lib/format";
import { CategoryDTO, ProductDTO } from "@/types/inventory";

export default function InventoryPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [currency, setCurrency] = useState("₹");
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [editItem, setEditItem] = useState<ProductDTO | null>(null);
  const [qty, setQty] = useState("");
  const [minLevel, setMinLevel] = useState("");
  const [purchase, setPurchase] = useState("");
  const [selling, setSelling] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (categoryId) params.set("categoryId", categoryId);
      params.set("stockFilter", stockFilter);

      const [prodRes, catRes, settingsRes] = await Promise.all([
        fetch(`/api/products?${params.toString()}`),
        fetch("/api/categories"),
        fetch("/api/settings"),
      ]);

      const prodData = await prodRes.json();
      const catData = await catRes.json();
      const settingsData = await settingsRes.json();

      setProducts(prodData.products ?? []);
      setCategories(Array.isArray(catData) ? catData : []);
      setCurrency(settingsData.settings?.currencySymbol ?? "₹");
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryId, stockFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const { totalUnits, stockValuation } = useMemo(() => {
    let units = 0;
    let value = 0;
    for (const p of products) {
      units += p.availableQuantity;
      value += p.purchasePrice * p.availableQuantity;
    }
    return { totalUnits: units, stockValuation: value };
  }, [products]);

  const adjustDelta = async (product: ProductDTO, delta: number) => {
    const res = await fetch(`/api/products/${product.id}/stock`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to adjust stock.", "error");
      return;
    }
    showToast(
      `Updated '${product.name}' stock to ${data.availableQuantity} units.`,
      "success"
    );
    loadData();
  };

  const openEditModal = (p: ProductDTO) => {
    setEditItem(p);
    setQty(String(p.availableQuantity));
    setMinLevel(String(p.minimumStockLevel));
    setPurchase(String(p.purchasePrice));
    setSelling(String(p.sellingPrice));
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    const res = await fetch(`/api/products/${editItem.id}/stock`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        availableQuantity: Number(qty),
        minimumStockLevel: Number(minLevel),
        purchasePrice: Number(purchase),
        sellingPrice: Number(selling),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to update inventory.", "error");
      return;
    }
    showToast(`Inventory updated for '${editItem.name}'.`, "success");
    setEditItem(null);
    loadData();
  };

  return (
    <AppShell
      title="Inventory & Stock Control"
      subtitle="Monitor stock valuation, restock shelves, and configure alert levels"
    >
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Filtered SKUs"
          value={products.length}
          icon={<PackageCheck className="h-5 w-5" />}
          accent="blue"
        />
        <KpiCard
          label="Total Available Units"
          value={totalUnits}
          icon={<Layers className="h-5 w-5" />}
          accent="cyan"
        />
        <KpiCard
          label="Inventory Valuation (Cost)"
          value={formatMoney(stockValuation, currency)}
          icon={<Wallet className="h-5 w-5" />}
          accent="green"
        />
      </div>

      {/* Filters */}
      <div className="glass-card mb-6 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Search Product</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="input-navy pl-9"
                placeholder="Name or Product ID"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input-navy"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Availability Status
            </label>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="input-navy"
            >
              <option value="ALL">All Stock Levels</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
              <option value="ALERT">All Alerts (Low + Out)</option>
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => {
                setKeyword("");
                setCategoryId("");
                setStockFilter("ALL");
              }}
              className="btn-secondary-navy w-full"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-blue-500/20 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-100">Stock &amp; Pricing Sheet</h2>
          <Link href="/alerts" className="btn-secondary-navy px-3 py-1.5 text-xs">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            <span>View Alerts</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy-950/75 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Product ID</th>
                <th className="px-4 py-3.5">Product Name</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5 text-right">Purchase</th>
                <th className="px-4 py-3.5 text-right">Selling</th>
                <th className="px-4 py-3.5 text-right">Available</th>
                <th className="px-4 py-3.5 text-right">Min Level</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Quick Adjust</th>
                <th className="px-4 py-3.5 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-500/10">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400">
                    Loading inventory...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400">
                    No inventory items matched.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr
                    key={p.id}
                    className={`transition hover:bg-blue-500/5 ${
                      p.availableQuantity <= 0
                        ? "bg-red-500/10"
                        : p.availableQuantity <= p.minimumStockLevel
                        ? "bg-amber-500/5"
                        : ""
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <code className="text-xs text-cyan-300">{p.productCode}</code>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-100">{p.name}</td>
                    <td className="px-4 py-3.5 text-slate-400">{p.category.name}</td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-slate-300">
                      {formatMoney(p.purchasePrice, currency)}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-slate-100">
                      {formatMoney(p.sellingPrice, currency)}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-base font-bold text-slate-50">
                      {p.availableQuantity}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-slate-400">
                      {p.minimumStockLevel}
                    </td>
                    <td className="px-4 py-3.5">
                      <StockBadge
                        availableQuantity={p.availableQuantity}
                        minimumStockLevel={p.minimumStockLevel}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          disabled={p.availableQuantity <= 0}
                          onClick={() => adjustDelta(p, -1)}
                          className="btn-secondary-navy px-2.5 py-1 text-xs"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustDelta(p, 1)}
                          className="btn-secondary-navy px-2.5 py-1 text-xs"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustDelta(p, 10)}
                          className="btn-secondary-navy px-2.5 py-1 text-xs text-cyan-300"
                        >
                          +10
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="btn-primary-glow px-2.5 py-1.5 text-xs"
                        title="Edit stock & pricing"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editItem)}
        title={`Update Inventory: ${editItem?.name ?? ""}`}
        onClose={() => setEditItem(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveDetails} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Available Quantity *
              </label>
              <input
                type="number"
                min="0"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="input-navy"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Minimum Stock Level *
              </label>
              <input
                type="number"
                min="0"
                value={minLevel}
                onChange={(e) => setMinLevel(e.target.value)}
                className="input-navy"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Purchase Price *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={purchase}
                onChange={(e) => setPurchase(e.target.value)}
                className="input-navy"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Selling Price *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={selling}
                onChange={(e) => setSelling(e.target.value)}
                className="input-navy"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditItem(null)}
              className="btn-secondary-navy"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary-glow">
              Save Stock Changes
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
