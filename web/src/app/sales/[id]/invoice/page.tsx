"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, Plus, Printer } from "lucide-react";
import { jsPDF } from "jspdf";
import { AppShell } from "@/components/AppShell";
import { formatDateTime, formatMoney, paymentMethodLabel } from "@/lib/format";
import { SaleDTO, StoreSettingsDTO } from "@/types/inventory";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const [sale, setSale] = useState<SaleDTO | null>(null);
  const [settings, setSettings] = useState<StoreSettingsDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/sales/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setSale(data.sale ?? null);
          setSettings(data.settings ?? null);
        }
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  const currency = settings?.currencySymbol ?? "₹";

  const handleDownloadPdf = () => {
    if (!sale || !settings) return;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pdfCurrency = currency === "₹" ? "Rs. " : `${currency} `;
    const fmt = (n: number) => `${pdfCurrency}${n.toFixed(2)}`;

    let y = 50;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text(settings.storeName, 40, y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(37, 99, 235);
    doc.text("TAX INVOICE", 555, y, { align: "right" });

    doc.setTextColor(71, 85, 105);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    y += 16;
    if (settings.tagline) {
      doc.text(settings.tagline, 40, y);
    }
    doc.text(`Invoice #: ${sale.invoiceNumber}`, 555, y, { align: "right" });

    y += 14;
    if (settings.address) {
      doc.text(settings.address, 40, y);
    }
    doc.text(`Date: ${formatDateTime(sale.saleDate)}`, 555, y, { align: "right" });

    y += 14;
    doc.text(`Phone: ${settings.phone || "-"}  |  GSTIN: ${settings.taxId || "-"}`, 40, y);
    doc.text(`Payment: ${paymentMethodLabel(sale.paymentMethod)}`, 555, y, {
      align: "right",
    });

    y += 24;
    doc.setFillColor(241, 245, 249);
    doc.rect(40, y, 515, 44, "F");
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("BILLED TO:", 50, y + 16);
    doc.setFont("helvetica", "normal");
    doc.text(sale.customerName, 50, y + 32);

    y += 64;
    doc.setFillColor(15, 23, 42);
    doc.rect(40, y, 515, 24, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text("Code", 48, y + 15);
    doc.text("Item", 125, y + 15);
    doc.text("Price", 370, y + 15, { align: "right" });
    doc.text("Qty", 435, y + 15, { align: "right" });
    doc.text("Total", 545, y + 15, { align: "right" });

    y += 24;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 41, 59);

    for (const item of sale.items) {
      doc.text(item.productCode, 48, y + 16);
      doc.text(item.productName.slice(0, 38), 125, y + 16);
      doc.text(fmt(item.unitPrice), 370, y + 16, { align: "right" });
      doc.text(String(item.quantity), 435, y + 16, { align: "right" });
      doc.text(fmt(item.lineTotal), 545, y + 16, { align: "right" });
      doc.setDrawColor(226, 232, 240);
      doc.line(40, y + 22, 555, y + 22);
      y += 24;
    }

    y += 18;
    doc.text("Subtotal:", 430, y, { align: "right" });
    doc.text(fmt(sale.subtotal), 545, y, { align: "right" });

    y += 18;
    doc.text(`GST / Tax (${sale.taxRate}%):`, 430, y, { align: "right" });
    doc.text(fmt(sale.taxAmount), 545, y, { align: "right" });

    y += 22;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Grand Total:", 430, y, { align: "right" });
    doc.text(fmt(sale.totalAmount), 545, y, { align: "right" });

    y += 42;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Thank you for shopping with ${settings.storeName}!`, 297, y, {
      align: "center",
    });

    doc.save(`${sale.invoiceNumber}.pdf`);
  };

  return (
    <AppShell title="Tax Invoice" subtitle={sale?.invoiceNumber ?? "Invoice Details"}>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Link href="/sales" className="btn-secondary-navy">
            <ArrowLeft className="h-4 w-4" /> All Sales
          </Link>
          <Link href="/billing" className="btn-secondary-navy">
            <Plus className="h-4 w-4" /> New Sale
          </Link>
        </div>

        {sale && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary-navy"
            >
              <Printer className="h-4 w-4" /> Print Invoice
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="btn-primary-glow"
            >
              <Download className="h-4 w-4" /> Download PDF
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="glass-card mx-auto max-w-3xl p-12 text-center text-slate-400">
          Loading invoice...
        </div>
      ) : !sale ? (
        <div className="glass-card mx-auto max-w-3xl p-12 text-center text-red-300">
          Invoice not found.
        </div>
      ) : (
        <div className="glass-card print-paper mx-auto max-w-3xl p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-4 border-b border-blue-500/20 pb-6 sm:flex-row">
            <div>
              <h2 className="text-2xl font-bold text-slate-50">
                {settings?.storeName}
              </h2>
              {settings?.tagline && (
                <p className="text-xs text-slate-400">{settings.tagline}</p>
              )}
              {settings?.address && (
                <p className="mt-2 text-xs text-slate-300">{settings.address}</p>
              )}
              <p className="text-xs text-slate-400">
                Phone: {settings?.phone || "-"} &nbsp;|&nbsp; GSTIN:{" "}
                {settings?.taxId || "-"}
              </p>
            </div>

            <div className="sm:text-right">
              <span className="inline-block rounded-lg bg-blue-500/20 px-3 py-1 text-xs font-bold text-cyan-300">
                TAX INVOICE
              </span>
              <p className="mt-2 text-lg font-bold text-slate-50">
                {sale.invoiceNumber}
              </p>
              <p className="text-xs text-slate-400">
                Date: {formatDateTime(sale.saleDate)}
              </p>
              <p className="text-xs text-slate-300">
                Payment:{" "}
                <strong className="text-slate-100">
                  {paymentMethodLabel(sale.paymentMethod)}
                </strong>
              </p>
            </div>
          </div>

          <div className="my-6 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Billed To
            </p>
            <p className="mt-1 text-sm font-bold text-slate-100">
              {sale.customerName}
            </p>
            {sale.customer && (
              <p className="mt-0.5 text-xs text-slate-300">
                {sale.customer.phoneNumber}
                {sale.customer.email ? ` | ${sale.customer.email}` : ""}
                {sale.customer.address ? ` — ${sale.customer.address}` : ""}
              </p>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-blue-500/20 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="py-3">#</th>
                  <th className="py-3">Product ID</th>
                  <th className="py-3">Item Description</th>
                  <th className="py-3 text-right">Unit Price</th>
                  <th className="py-3 text-right">Qty</th>
                  <th className="py-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-500/10">
                {sale.items.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="py-3 text-slate-400">{idx + 1}</td>
                    <td className="py-3">
                      <code className="text-xs text-cyan-300">
                        {item.productCode}
                      </code>
                    </td>
                    <td className="py-3 font-semibold text-slate-100">
                      {item.productName}
                    </td>
                    <td className="tabular-nums py-3 text-right text-slate-300">
                      {formatMoney(item.unitPrice, currency)}
                    </td>
                    <td className="tabular-nums py-3 text-right text-slate-200">
                      {item.quantity}
                    </td>
                    <td className="tabular-nums py-3 text-right font-semibold text-slate-100">
                      {formatMoney(item.lineTotal, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-end">
            <div className="w-full max-w-xs space-y-2 rounded-xl border border-blue-500/20 bg-navy-950/70 p-4 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold text-slate-100">
                  {formatMoney(sale.subtotal, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>GST / Tax ({sale.taxRate}%)</span>
                <span className="tabular-nums font-semibold text-slate-100">
                  {formatMoney(sale.taxAmount, currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-blue-500/20 pt-2 text-base font-bold">
                <span>Grand Total</span>
                <span className="tabular-nums text-cyan-300">
                  {formatMoney(sale.totalAmount, currency)}
                </span>
              </div>
            </div>
          </div>

          {sale.notes && (
            <p className="mt-4 text-xs text-slate-400">
              <strong>Notes:</strong> {sale.notes}
            </p>
          )}

          <p className="mt-8 border-t border-blue-500/20 pt-4 text-center text-xs text-slate-400">
            Thank you for shopping with {settings?.storeName}!
          </p>
        </div>
      )}
    </AppShell>
  );
}
