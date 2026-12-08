"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Mail, MapPin, Phone, Receipt, UserCheck, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { formatDateTime, formatMoney, paymentMethodLabel } from "@/lib/format";
import { CustomerDTO, SaleDTO } from "@/types/inventory";

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<CustomerDTO | null>(null);
  const [purchases, setPurchases] = useState<SaleDTO[]>([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [currency, setCurrency] = useState("₹");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/customers/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setCustomer(data.customer ?? null);
          setPurchases(data.purchases ?? []);
          setTotalSpent(data.totalSpent ?? 0);
          setCurrency(data.settings?.currencySymbol ?? "₹");
        }
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  return (
    <AppShell
      title="Customer Purchase History"
      subtitle={customer?.fullName ?? "Customer Profile"}
    >
      <div className="mb-4">
        <Link href="/customers" className="btn-secondary-navy px-3 py-1.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers
        </Link>
      </div>

      {loading ? (
        <div className="glass-card p-10 text-center text-slate-400">
          Loading customer profile...
        </div>
      ) : !customer ? (
        <div className="glass-card p-10 text-center text-red-300">
          Customer not found.
        </div>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="glass-card p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/20 text-cyan-300">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-100">
                    {customer.fullName}
                  </h2>
                  <code className="text-xs text-cyan-300">{customer.customerCode}</code>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-slate-300">
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-cyan-400" />
                  {customer.phoneNumber}
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-cyan-400" />
                  {customer.email || "No email provided"}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                  {customer.address || "No address provided"}
                </p>
              </div>
            </div>

            <KpiCard
              label="Total Invoices"
              value={purchases.length}
              subtitle="Completed store bills"
              icon={<Receipt className="h-5 w-5" />}
              accent="blue"
            />
            <KpiCard
              label="Lifetime Purchase Value"
              value={formatMoney(totalSpent, currency)}
              subtitle="Including GST/tax"
              icon={<Wallet className="h-5 w-5" />}
              accent="green"
            />
          </div>

          <div className="glass-card overflow-hidden">
            <div className="border-b border-blue-500/20 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-100">Purchase History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-950/75 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3.5">Invoice #</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Items Purchased</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-4 py-3.5 text-right">Total Bill</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-500/10">
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        This customer has not made any purchases yet.
                      </td>
                    </tr>
                  ) : (
                    purchases.map((sale) => (
                      <tr key={sale.id} className="hover:bg-blue-500/5">
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/sales/${sale.id}/invoice`}
                            className="font-bold text-cyan-400 hover:underline"
                          >
                            {sale.invoiceNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-400">
                          {formatDateTime(sale.saleDate)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-200">
                          {sale.items
                            .map((i) => `${i.productName} (×${i.quantity})`)
                            .join(", ")}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-medium text-blue-300">
                            {paymentMethodLabel(sale.paymentMethod)}
                          </span>
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-right font-bold text-slate-100">
                          {formatMoney(sale.totalAmount, currency)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Link
                            href={`/sales/${sale.id}/invoice`}
                            className="btn-primary-glow px-3 py-1.5 text-xs"
                          >
                            View Invoice
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
