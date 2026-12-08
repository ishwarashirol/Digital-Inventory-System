"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  Clock,
  Layers,
  Package,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { ChartCanvas } from "@/components/ChartCanvas";
import { StockBadge } from "@/components/StockBadge";
import { formatDateTime, formatMoney, paymentMethodLabel } from "@/lib/format";
import { DashboardResponse } from "@/types/inventory";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((json: DashboardResponse) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  const currency = data?.settings?.currencySymbol ?? "₹";

  const weeklyChartData = useMemo(
    () => ({
      labels: data?.weeklyLabels ?? [],
      datasets: [
        {
          label: "Sales Revenue",
          data: data?.weeklyRevenue ?? [],
          backgroundColor: "rgba(59, 130, 246, 0.65)",
          borderColor: "#3b82f6",
          borderWidth: 1.5,
          borderRadius: 8,
          hoverBackgroundColor: "#38bdf8",
        },
      ],
    }),
    [data]
  );

  const monthlyChartData = useMemo(
    () => ({
      labels: data?.monthlyLabels ?? [],
      datasets: [
        {
          label: "Monthly Revenue",
          data: data?.monthlyRevenue ?? [],
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56, 189, 248, 0.16)",
          fill: true,
          tension: 0.35,
          pointBackgroundColor: "#3b82f6",
          pointBorderColor: "#ffffff",
          pointRadius: 5,
        },
      ],
    }),
    [data]
  );

  const chartOptions = useMemo(
    () => ({
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { color: "#94a3b8" } },
        y: {
          beginAtZero: true,
          grid: { color: "rgba(148, 163, 184, 0.12)" },
          ticks: {
            color: "#94a3b8",
            callback: (val: string | number) => `${currency}${val}`,
          },
        },
      },
    }),
    [currency]
  );

  return (
    <AppShell
      title="Dashboard Overview"
      subtitle="Real-time inventory health, POS revenue & alerts"
    >
      {loading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-blue-500/15 bg-navy-900/60"
            />
          ))}
        </div>
      ) : (
        <>
          {/* 6 KPI Cards */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <KpiCard
              label="Total Products"
              value={data.totalProducts}
              subtitle="Active catalog SKUs"
              icon={<Package className="h-5 w-5" />}
              accent="blue"
            />
            <KpiCard
              label="Total Stock Qty"
              value={data.totalStockQuantity}
              subtitle="Units in store"
              icon={<Layers className="h-5 w-5" />}
              accent="cyan"
            />
            <KpiCard
              label="Today's Sales"
              value={formatMoney(data.todayRevenue, currency)}
              subtitle={`${data.todaySalesCount} bills completed today`}
              icon={<Banknote className="h-5 w-5" />}
              accent="green"
            />
            <KpiCard
              label="Total Revenue"
              value={formatMoney(data.totalRevenue, currency)}
              subtitle="Cumulative gross sales"
              icon={<TrendingUp className="h-5 w-5" />}
              accent="purple"
            />
            <KpiCard
              label="Low Stock Products"
              value={data.lowStockCount}
              subtitle={`${data.outOfStockCount} out of stock`}
              icon={<AlertTriangle className="h-5 w-5" />}
              accent={data.lowStockCount > 0 ? "amber" : "green"}
            />
            <KpiCard
              label="Total Customers"
              value={data.totalCustomers}
              subtitle="Registered profiles"
              icon={<Users className="h-5 w-5" />}
              accent="blue"
            />
          </div>

          {/* Charts */}
          <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="glass-card p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-100">
                    Weekly Sales (Last 7 Days)
                  </h2>
                  <p className="text-xs text-slate-400">Daily revenue performance</p>
                </div>
                <Link
                  href="/analytics?range=weekly"
                  className="btn-secondary-navy px-3 py-1.5 text-xs"
                >
                  Details
                </Link>
              </div>
              <ChartCanvas type="bar" data={weeklyChartData} options={chartOptions} />
            </div>

            <div className="glass-card p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-100">
                    Monthly Revenue (Last 6 Months)
                  </h2>
                  <p className="text-xs text-slate-400">Monthly billing trajectory</p>
                </div>
                <Link
                  href="/analytics?range=monthly"
                  className="btn-secondary-navy px-3 py-1.5 text-xs"
                >
                  Report
                </Link>
              </div>
              <ChartCanvas type="line" data={monthlyChartData} options={chartOptions} />
            </div>
          </div>

          {/* Bottom 3 Panels */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Best-Selling Products */}
            <div className="glass-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-blue-500/20 px-5 py-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                  <Trophy className="h-4 w-4 text-amber-400" /> Best-Selling Products
                </h3>
                <Link href="/analytics" className="text-xs text-cyan-400 hover:underline">
                  View All
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-navy-950/70 text-[11px] uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3 text-right">Sold</th>
                      <th className="px-4 py-3 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-500/10">
                    {data.bestSellingProducts.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-xs text-slate-400">
                          No sales recorded yet.
                        </td>
                      </tr>
                    ) : (
                      data.bestSellingProducts.map((item) => (
                        <tr key={item.productCode} className="hover:bg-blue-500/5">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-100">{item.productName}</p>
                            <p className="text-xs text-slate-400">{item.productCode}</p>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right">
                            <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-xs font-semibold text-blue-300">
                              {item.quantitySold} units
                            </span>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-100">
                            {formatMoney(item.revenue, currency)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Low Stock Notifications */}
            <div className="glass-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-blue-500/20 px-5 py-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                  <AlertTriangle className="h-4 w-4 text-red-400" /> Low-Stock Notifications
                </h3>
                <Link
                  href="/alerts"
                  className="btn-secondary-navy px-2.5 py-1 text-xs"
                >
                  Manage Alerts
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-navy-950/70 text-[11px] uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3 text-right">Stock / Min</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-500/10">
                    {data.lowStockProducts.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-xs text-emerald-400">
                          All products are sufficiently stocked!
                        </td>
                      </tr>
                    ) : (
                      data.lowStockProducts.slice(0, 6).map((prod) => (
                        <tr
                          key={prod.id}
                          className={
                            prod.availableQuantity <= 0
                              ? "bg-red-500/10"
                              : "bg-amber-500/5"
                          }
                        >
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-100">{prod.name}</p>
                            <p className="text-xs text-slate-400">{prod.category.name}</p>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right">
                            <span className="font-bold text-slate-100">
                              {prod.availableQuantity}
                            </span>
                            <span className="text-slate-400">
                              {" "}
                              / {prod.minimumStockLevel}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <StockBadge
                              availableQuantity={prod.availableQuantity}
                              minimumStockLevel={prod.minimumStockLevel}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Sales */}
            <div className="glass-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-blue-500/20 px-5 py-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                  <Clock className="h-4 w-4 text-cyan-400" /> Recent Transactions
                </h3>
                <Link href="/sales" className="text-xs text-cyan-400 hover:underline">
                  All Sales
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-navy-950/70 text-[11px] uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Invoice</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-500/10">
                    {data.recentSales.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-xs text-slate-400">
                          No recent transactions.
                        </td>
                      </tr>
                    ) : (
                      data.recentSales.slice(0, 6).map((sale) => (
                        <tr key={sale.id} className="hover:bg-blue-500/5">
                          <td className="px-4 py-3">
                            <Link
                              href={`/sales/${sale.id}/invoice`}
                              className="font-semibold text-cyan-400 hover:underline"
                            >
                              {sale.invoiceNumber}
                            </Link>
                            <p className="text-[11px] text-slate-400">
                              {formatDateTime(sale.saleDate)}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-slate-100">{sale.customerName}</p>
                            <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300">
                              {paymentMethodLabel(sale.paymentMethod)}
                            </span>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-bold text-slate-100">
                            {formatMoney(sale.totalAmount, currency)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
