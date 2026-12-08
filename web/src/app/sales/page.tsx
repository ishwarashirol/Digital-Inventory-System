"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, FileText, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatDateTime, formatMoney, paymentMethodLabel } from "@/lib/format";
import { SaleDTO } from "@/types/inventory";

export default function SalesPage() {
  const [sales, setSales] = useState<SaleDTO[]>([]);
  const [filteredTotal, setFilteredTotal] = useState(0);
  const [currency, setCurrency] = useState("₹");
  const [invoice, setInvoice] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [loading, setLoading] = useState(true);

  const loadSales = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (invoice.trim()) params.set("invoice", invoice.trim());
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);
      if (paymentMethod) params.set("paymentMethod", paymentMethod);

      const [salesRes, setRes] = await Promise.all([
        fetch(`/api/sales?${params.toString()}`),
        fetch("/api/settings"),
      ]);
      const salesData = await salesRes.json();
      const setData = await setRes.json();

      setSales(salesData.sales ?? []);
      setFilteredTotal(salesData.filteredTotal ?? 0);
      setCurrency(setData.settings?.currencySymbol ?? "₹");
    } finally {
      setLoading(false);
    }
  }, [invoice, fromDate, toDate, paymentMethod]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  return (
    <AppShell
      title="Sales Transactions"
      subtitle="Search invoices, filter by date & payment method, and view receipts"
    >
      {/* Filters */}
      <div className="glass-card mb-6 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Invoice # or Customer
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={invoice}
                onChange={(e) => setInvoice(e.target.value)}
                className="input-navy pl-9"
                placeholder="e.g. INV-2026..."
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="input-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="input-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="input-navy"
            >
              <option value="">All Methods</option>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setInvoice("");
                setFromDate("");
                setToDate("");
                setPaymentMethod("");
              }}
              className="btn-secondary-navy w-full"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-500/20 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-100">
            All Sales Records{" "}
            <span className="ml-2 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs text-blue-300">
              {sales.length}
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Filtered Revenue:{" "}
            <span className="tabular-nums font-bold text-cyan-300">
              {formatMoney(filteredTotal, currency)}
            </span>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy-950/75 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Invoice #</th>
                <th className="px-4 py-3.5">Date &amp; Time</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Purchased Items</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5 text-right">Subtotal</th>
                <th className="px-4 py-3.5 text-right">Tax</th>
                <th className="px-4 py-3.5 text-right">Total Bill</th>
                <th className="px-4 py-3.5 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-500/10">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    Loading sales...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    No sales transactions found for the selected filters.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s.id} className="transition hover:bg-blue-500/5">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/sales/${s.id}/invoice`}
                        className="font-bold text-cyan-400 hover:underline"
                      >
                        {s.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-400">
                      {formatDateTime(s.saleDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      {s.customerId ? (
                        <Link
                          href={`/customers/${s.customerId}`}
                          className="font-semibold text-slate-100 hover:text-cyan-300"
                        >
                          {s.customerName}
                        </Link>
                      ) : (
                        <span className="text-slate-400">{s.customerName}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {s.items.slice(0, 2).map((it) => (
                        <div key={it.id} className="text-slate-200">
                          {it.productName}{" "}
                          <span className="text-slate-400">&times; {it.quantity}</span>
                        </div>
                      ))}
                      {s.items.length > 2 && (
                        <span className="text-cyan-400">
                          +{s.items.length - 2} more items
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-medium text-blue-300">
                        {paymentMethodLabel(s.paymentMethod)}
                      </span>
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-slate-300">
                      {formatMoney(s.subtotal, currency)}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-slate-400">
                      {formatMoney(s.taxAmount, currency)}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right font-bold text-slate-100">
                      {formatMoney(s.totalAmount, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/sales/${s.id}/invoice`}
                        className="btn-primary-glow px-3 py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <FileText className="h-3.5 w-3.5" />
                      </Link>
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
