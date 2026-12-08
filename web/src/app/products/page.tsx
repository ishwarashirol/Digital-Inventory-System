"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FolderPlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { StockBadge } from "@/components/StockBadge";
import { useToast } from "@/components/ToastProvider";
import { formatDateOnly, formatMoney } from "@/lib/format";
import { CategoryDTO, ProductDTO } from "@/types/inventory";

export default function ProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [currency, setCurrency] = useState("₹");
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [suggestedCode, setSuggestedCode] = useState("PRD-1001");
  const [loading, setLoading] = useState(true);

  // Add / Edit Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null);
  const [formCode, setFormCode] = useState("");
  const [formName, setFormName] = useState("");
  const [formCatId, setFormCatId] = useState("");
  const [formPurchase, setFormPurchase] = useState("");
  const [formSelling, setFormSelling] = useState("");
  const [formQty, setFormQty] = useState("0");
  const [formMin, setFormMin] = useState("5");
  const [formDesc, setFormDesc] = useState("");

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (categoryId) params.set("categoryId", categoryId);

      const [prodRes, catRes, settingsRes] = await Promise.all([
        fetch(`/api/products?${params.toString()}`),
        fetch("/api/categories"),
        fetch("/api/settings"),
      ]);

      const prodData = await prodRes.json();
      const catData = await catRes.json();
      const settingsData = await settingsRes.json();

      setProducts(prodData.products ?? []);
      setSuggestedCode(prodData.suggestedProductCode ?? "PRD-1001");
      setCategories(Array.isArray(catData) ? catData : []);
      setCurrency(settingsData.settings?.currencySymbol ?? "₹");
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormCode(suggestedCode);
    setFormName("");
    setFormCatId(categories[0]?.id ? String(categories[0].id) : "");
    setFormPurchase("");
    setFormSelling("");
    setFormQty("0");
    setFormMin("5");
    setFormDesc("");
    setProductModalOpen(true);
  };

  const openEditModal = (p: ProductDTO) => {
    setEditingProduct(p);
    setFormCode(p.productCode);
    setFormName(p.name);
    setFormCatId(String(p.categoryId));
    setFormPurchase(String(p.purchasePrice));
    setFormSelling(String(p.sellingPrice));
    setFormQty(String(p.availableQuantity));
    setFormMin(String(p.minimumStockLevel));
    setFormDesc(p.description ?? "");
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      productCode: formCode,
      name: formName,
      categoryId: Number(formCatId),
      purchasePrice: Number(formPurchase),
      sellingPrice: Number(formSelling),
      availableQuantity: Number(formQty),
      minimumStockLevel: Number(formMin),
      description: formDesc,
    };

    const url = editingProduct ? `/api/products/${editingProduct.id}` : "/api/products";
    const method = editingProduct ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to save product.", "error");
      return;
    }

    showToast(
      editingProduct
        ? `Product '${data.name}' updated.`
        : `Product '${data.name}' added successfully.`,
      "success"
    );
    setProductModalOpen(false);
    loadData();
  };

  const handleDeleteProduct = async (p: ProductDTO) => {
    if (!window.confirm(`Delete '${p.name}' permanently?`)) return;
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not delete product.", "error");
      return;
    }
    showToast(`Product '${p.name}' deleted.`, "success");
    loadData();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName, description: catDesc }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not create category.", "error");
      return;
    }
    showToast(`Category '${data.name}' added.`, "success");
    setCatName("");
    setCatDesc("");
    setCatModalOpen(false);
    loadData();
  };

  return (
    <AppShell
      title="Product Catalog"
      subtitle="Add, edit, search, and categorize store inventory items"
    >
      {/* Filter & Actions */}
      <div className="glass-card mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Search by Name or Product ID
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="input-navy pl-9"
                  placeholder="e.g. Basmati Rice or PRD-1001"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Filter by Category
              </label>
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
          </div>

          <div className="flex flex-wrap gap-2">
            {(keyword || categoryId) && (
              <button
                type="button"
                onClick={() => {
                  setKeyword("");
                  setCategoryId("");
                }}
                className="btn-secondary-navy"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setCatModalOpen(true)}
              className="btn-secondary-navy"
            >
              <FolderPlus className="h-4 w-4 text-cyan-400" />
              <span>New Category</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="btn-primary-glow"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-blue-500/20 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-100">
            All Products{" "}
            <span className="ml-2 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs text-blue-300">
              {products.length}
            </span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy-950/75 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Product ID</th>
                <th className="px-4 py-3.5">Product Name</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5 text-right">Purchase</th>
                <th className="px-4 py-3.5 text-right">Selling</th>
                <th className="px-4 py-3.5 text-right">Stock</th>
                <th className="px-4 py-3.5 text-right">Min Level</th>
                <th className="px-4 py-3.5">Availability</th>
                <th className="px-4 py-3.5">Date Added</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-500/10">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400">
                    No products found. Click <strong>Add Product</strong> to create one.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr
                    key={p.id}
                    className={`transition hover:bg-blue-500/5 ${
                      p.availableQuantity <= 0
                        ? "bg-red-500/5"
                        : p.availableQuantity <= p.minimumStockLevel
                        ? "bg-amber-500/5"
                        : ""
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <code className="rounded bg-navy-950 px-2 py-0.5 text-xs font-semibold text-cyan-300">
                        {p.productCode}
                      </code>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-100">{p.name}</p>
                      {p.description && (
                        <p className="max-w-xs truncate text-xs text-slate-400">
                          {p.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-medium text-blue-300">
                        {p.category.name}
                      </span>
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-slate-300">
                      {formatMoney(p.purchasePrice, currency)}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right font-semibold text-slate-100">
                      {formatMoney(p.sellingPrice, currency)}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right font-bold text-slate-100">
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
                    <td className="px-4 py-3.5 text-xs text-slate-400">
                      {formatDateOnly(p.dateAdded)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="btn-secondary-navy px-2.5 py-1.5 text-xs"
                          title="Edit product"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="btn-danger-soft px-2.5 py-1.5 text-xs"
                          title="Delete product"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      {/* Add / Edit Product Modal */}
      <Modal
        open={productModalOpen}
        title={editingProduct ? "Edit Product" : "Add New Product"}
        onClose={() => setProductModalOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Product ID *</label>
              <input
                type="text"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                className="input-navy"
                required
                placeholder="PRD-1001"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-300">Product Name *</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="input-navy"
                required
                placeholder="Enter product name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Category *</label>
              <select
                value={formCatId}
                onChange={(e) => setFormCatId(e.target.value)}
                className="input-navy"
                required
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Purchase Price *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formPurchase}
                onChange={(e) => setFormPurchase(e.target.value)}
                className="input-navy"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Selling Price *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={formSelling}
                onChange={(e) => setFormSelling(e.target.value)}
                className="input-navy"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Available Quantity *
              </label>
              <input
                type="number"
                min="0"
                value={formQty}
                onChange={(e) => setFormQty(e.target.value)}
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
                value={formMin}
                onChange={(e) => setFormMin(e.target.value)}
                className="input-navy"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Description</label>
            <textarea
              rows={2}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              className="input-navy"
              placeholder="Optional description"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="btn-secondary-navy"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary-glow">
              {editingProduct ? "Update Product" : "Save Product"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Category Modal */}
      <Modal
        open={catModalOpen}
        title="Add New Category"
        onClose={() => setCatModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Category Name *</label>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="input-navy"
              required
              placeholder="e.g. Electronics"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Description</label>
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="input-navy"
              placeholder="Optional description"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="btn-secondary-navy"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary-glow">
              Create Category
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
