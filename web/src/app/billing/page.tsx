"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { StockBadge } from "@/components/StockBadge";
import { useToast } from "@/components/ToastProvider";
import { formatMoney, round2 } from "@/lib/format";
import {
  CategoryDTO,
  CustomerDTO,
  PaymentMethod,
  ProductDTO,
} from "@/types/inventory";

interface CartLine {
  product: ProductDTO;
  quantity: number;
}

export default function BillingPosPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [currency, setCurrency] = useState("₹");
  const [nextInvoice, setNextInvoice] = useState("INV-NEW");

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [taxRate, setTaxRate] = useState("5");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Quick customer modal
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [qcName, setQcName] = useState("");
  const [qcPhone, setQcPhone] = useState("");
  const [qcEmail, setQcEmail] = useState("");
  const [qcAddress, setQcAddress] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/products").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/customers").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/sales").then((r) => r.json()),
    ]).then(([prodData, catData, custData, setData, salesData]) => {
      setProducts(prodData.products ?? []);
      setCategories(Array.isArray(catData) ? catData : []);
      setCustomers(Array.isArray(custData) ? custData : []);
      setCurrency(setData.settings?.currencySymbol ?? "₹");
      setTaxRate(String(setData.settings?.defaultTaxRate ?? 5));
      setNextInvoice(salesData.nextInvoiceNumber ?? "INV-NEW");
    });
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.productCode.toLowerCase().includes(q);
      const matchCat = !categoryId || String(p.categoryId) === categoryId;
      return matchQ && matchCat;
    });
  }, [products, search, categoryId]);

  const addToCart = (product: ProductDTO) => {
    if (product.availableQuantity <= 0) {
      showToast(`'${product.name}' is currently out of stock.`, "error");
      return;
    }
    setCart((prev) => {
      const existing = prev.find((line) => line.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.availableQuantity) {
          showToast(
            `Cannot add more '${product.name}'. Only ${product.availableQuantity} available.`,
            "error"
          );
          return prev;
        }
        return prev.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: line.quantity + 1 }
            : line
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: number, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((l) => l.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((l) => {
        if (l.product.id !== productId) return l;
        if (nextQty > l.product.availableQuantity) {
          showToast(
            `Only ${l.product.availableQuantity} units of '${l.product.name}' in stock.`,
            "error"
          );
          return { ...l, quantity: l.product.availableQuantity };
        }
        return { ...l, quantity: nextQty };
      })
    );
  };

  const subtotal = useMemo(
    () =>
      round2(
        cart.reduce((sum, l) => sum + l.product.sellingPrice * l.quantity, 0)
      ),
    [cart]
  );

  const numericTax = useMemo(() => {
    const parsed = Number(taxRate);
    if (!Number.isFinite(parsed) || parsed < 0) return 0;
    if (parsed > 100) return 100;
    return parsed;
  }, [taxRate]);

  const taxAmount = round2((subtotal * numericTax) / 100);
  const grandTotal = round2(subtotal + taxAmount);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      showToast("Your cart is empty. Add at least one product.", "error");
      return;
    }
    const parsedTax = Number(taxRate);
    if (!Number.isFinite(parsedTax) || parsedTax < 0 || parsedTax > 100) {
      showToast("GST / Tax % must be between 0 and 100.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: customerId ? Number(customerId) : null,
          taxRate: parsedTax,
          paymentMethod,
          notes,
          items: cart.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to complete sale.", "error");
        setSubmitting(false);
        return;
      }

      showToast(`Invoice ${data.invoiceNumber} created!`, "success");
      router.push(`/sales/${data.saleId}/invoice`);
    } catch {
      showToast("Network error while saving invoice.", "error");
      setSubmitting(false);
    }
  };

  const handleQuickCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: qcName,
        phoneNumber: qcPhone,
        email: qcEmail,
        address: qcAddress,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to add customer.", "error");
      return;
    }
    setCustomers((prev) => [data, ...prev]);
    setCustomerId(String(data.id));
    setQcName("");
    setQcPhone("");
    setQcEmail("");
    setQcAddress("");
    setCustModalOpen(false);
    showToast(`Customer '${data.fullName}' added and selected.`, "success");
  };

  return (
    <AppShell
      title="Billing & Point of Sale (POS)"
      subtitle="Select products, configure GST, choose payment method & generate invoice"
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Product Grid */}
        <div className="glass-card flex flex-col xl:col-span-7">
          <div className="flex flex-col gap-3 border-b border-blue-500/20 p-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-bold text-slate-100">Select Products</h2>
            <div className="flex flex-1 gap-2 sm:max-w-md">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input-navy py-2 pl-9 text-xs"
                  placeholder="Search product or ID..."
                />
              </div>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="input-navy w-40 py-2 text-xs"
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

          <div className="grid max-h-[680px] grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2 md:grid-cols-3">
            {filteredProducts.length === 0 ? (
              <div className="col-span-full py-12 text-center text-sm text-slate-400">
                No matching products found.
              </div>
            ) : (
              filteredProducts.map((p) => {
                const disabled = p.availableQuantity <= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => addToCart(p)}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                      disabled
                        ? "cursor-not-allowed border-red-500/15 bg-navy-950/50 opacity-50"
                        : "border-blue-500/20 bg-navy-950/80 hover:-translate-y-0.5 hover:border-blue-400/60 hover:bg-navy-800/80"
                    }`}
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-1">
                        <code className="text-[11px] font-semibold text-cyan-300">
                          {p.productCode}
                        </code>
                        <StockBadge
                          availableQuantity={p.availableQuantity}
                          minimumStockLevel={p.minimumStockLevel}
                        />
                      </div>
                      <p className="text-sm font-semibold text-slate-100">{p.name}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {p.category.name} &bull; Stock: {p.availableQuantity}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-blue-500/15 pt-2.5">
                      <span className="tabular-nums text-sm font-bold text-cyan-300">
                        {formatMoney(p.sellingPrice, currency)}
                      </span>
                      {!disabled && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-blue-500/20 px-2 py-0.5 text-xs font-semibold text-blue-300">
                          <Plus className="h-3 w-3" /> Add
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Cart & Checkout */}
        <div className="glass-card flex flex-col xl:col-span-5">
          <div className="flex items-center justify-between border-b border-blue-500/20 px-5 py-4">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <ShoppingCart className="h-4 w-4 text-cyan-400" /> Current Bill
              </h2>
              <p className="text-xs text-slate-400">
                Next Invoice:{" "}
                <code className="text-cyan-300">{nextInvoice}</code>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCart([])}
              className="btn-secondary-navy px-3 py-1.5 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          </div>

          <div className="space-y-4 p-5">
            {/* Customer selector */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Customer</label>
                <button
                  type="button"
                  onClick={() => setCustModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" /> New Customer
                </button>
              </div>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="input-navy"
              >
                <option value="">Walk-in Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.phoneNumber})
                  </option>
                ))}
              </select>
            </div>

            {/* Cart Table */}
            <div className="max-h-64 overflow-y-auto rounded-xl border border-blue-500/20 bg-navy-950/70">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-blue-500/15 bg-navy-950 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">Item</th>
                    <th className="px-2 py-2.5 text-center">Qty</th>
                    <th className="px-3 py-2.5 text-right">Total</th>
                    <th className="px-2 py-2.5"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-500/10">
                  {cart.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        Click any product on the left to add it to the cart.
                      </td>
                    </tr>
                  ) : (
                    cart.map((line) => (
                      <tr key={line.product.id}>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-100">
                            {line.product.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {formatMoney(line.product.sellingPrice, currency)} &bull;
                            Stock: {line.product.availableQuantity}
                          </p>
                        </td>
                        <td className="px-2 py-2.5">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQty(line.product.id, line.quantity - 1)
                              }
                              className="rounded-lg border border-blue-500/25 bg-navy-900 p-1 text-slate-200 hover:bg-blue-500/20"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <input
                              type="number"
                              min="1"
                              max={line.product.availableQuantity}
                              value={line.quantity}
                              onChange={(e) =>
                                updateCartQty(
                                  line.product.id,
                                  Number(e.target.value) || 1
                                )
                              }
                              className="w-11 rounded-lg border border-blue-500/25 bg-navy-900 py-1 text-center text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQty(line.product.id, line.quantity + 1)
                              }
                              className="rounded-lg border border-blue-500/25 bg-navy-900 p-1 text-slate-200 hover:bg-blue-500/20"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                        <td className="tabular-nums px-3 py-2.5 text-right font-semibold text-slate-100">
                          {formatMoney(
                            line.product.sellingPrice * line.quantity,
                            currency
                          )}
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.product.id, 0)}
                            className="text-red-400 hover:text-red-300"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* GST & Payment Method */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  GST / Tax (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="input-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["CASH", "UPI", "CARD"] as PaymentMethod[]).map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                        paymentMethod === pm
                          ? "border-blue-400 bg-blue-600 text-white shadow-md shadow-blue-600/30"
                          : "border-blue-500/25 bg-navy-950 text-slate-300 hover:border-blue-400/50"
                      }`}
                    >
                      {pm === "CASH" ? "Cash" : pm === "UPI" ? "UPI" : "Card"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Bill Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input-navy"
                placeholder="Optional remarks or reference"
              />
            </div>

            {/* Totals Box */}
            <div className="space-y-1.5 rounded-xl border border-blue-500/25 bg-navy-950/90 p-4 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold text-slate-100">
                  {formatMoney(subtotal, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>GST / Tax ({numericTax}%)</span>
                <span className="tabular-nums font-semibold text-slate-100">
                  {formatMoney(taxAmount, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-blue-500/20 pt-2.5">
                <span className="font-bold text-slate-100">Grand Total</span>
                <span className="tabular-nums text-2xl font-extrabold text-cyan-300">
                  {formatMoney(grandTotal, currency)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="btn-primary-glow w-full py-3 text-base"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>
                {submitting
                  ? "Completing Sale..."
                  : "Complete Sale & Generate Invoice"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Customer Modal */}
      <Modal
        open={custModalOpen}
        title="Quick Add Customer"
        onClose={() => setCustModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleQuickCustomer} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Full Name *</label>
            <input
              type="text"
              value={qcName}
              onChange={(e) => setQcName(e.target.value)}
              className="input-navy"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Phone Number *</label>
            <input
              type="text"
              value={qcPhone}
              onChange={(e) => setQcPhone(e.target.value)}
              className="input-navy"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Email</label>
            <input
              type="email"
              value={qcEmail}
              onChange={(e) => setQcEmail(e.target.value)}
              className="input-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Address</label>
            <input
              type="text"
              value={qcAddress}
              onChange={(e) => setQcAddress(e.target.value)}
              className="input-navy"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCustModalOpen(false)}
              className="btn-secondary-navy"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary-glow">
              Add &amp; Select
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
