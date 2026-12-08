"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, Receipt, TrendingUp, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { ChartCanvas } from "@/components/ChartCanvas";
import { formatMoney } from "@/lib/format";
import { AnalyticsResponse } from "@/types/inventory";

function AnalyticsContent() {
  const searchParams = useSearchParams();
  const initialRange = searchParams.get("range") ?? "monthly";

  const [activeRange, setActiveRange] = useState(initialRange);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(
    async (range: string, customStart?: string, customEnd?: string) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (customStart && customEnd) {
          params.set("startDate", customStart);
          params.set("endDate", customEnd);
        } else {
          params.set("range", range);
        }
        const res = await fetch(`/api/analytics?${params.toString()}`);
        const data: AnalyticsResponse = await res.json();
        setReport(data);
        setStartDate(data.startDate);
        setEndDate(data.endDate);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadAnalytics(initialRange);
  }, [initialRange, loadAnalytics]);

  const currency = report?.settings?.currencySymbol ?? "₹";

  const selectPreset = (range: string) => {
    setActiveRange(range);
    loadAnalytics(range);
  };

  const applyCustomRange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) return;
    setActiveRange("custom");
    loadAnalytics("custom", startDate, endDate);
  };

  const trendData = useMemo(
    () => ({
      labels: report?.trendLabels ?? [],
      datasets: [
        {
          label: "Revenue",
          data: report?.trendRevenue ?? [],
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59, 130, 246, 0.18)",
          fill: true,
          tension: 0.35,
          pointBackgroundColor: "#38bdf8",
          pointRadius: 4,
        },
      ],
    }),
    [report]
  );

  const paymentData = useMemo(
    () => ({
      labels: report?.paymentLabels ?? [],
      datasets: [
        {
          data: report?.paymentValues ?? [],
          backgroundColor: ["#3b82f6", "#38bdf8", "#8b5cf6"],
          borderColor: "#081023",
          borderWidth: 3,
        },
      ],
    }),
    [report]
  );

  const categoryData = useMemo(
    () => ({
      labels: report?.categoryLabels ?? [],
      datasets: [
        {
          label: "Category Revenue",
          data: report?.categoryValues ?? [],
          backgroundColor: "rgba(56, 189, 248, 0.65)",
          borderColor: "#38bdf8",
          borderWidth: 1.5,
          borderRadius: 8,
        },
      ],
    }),
    [report]
  );

  const topProductsData = useMemo(
    () => ({
      labels: report?.bestSellingProducts.map((p) => p.productName) ?? [],
      datasets: [
        {
          label: "Units Sold",
          data: report?.bestSellingProducts.map((p) => p.quantitySold) ?? [],
          backgroundColor: "rgba(59, 130, 246, 0.72)",
          borderColor: "#60a5fa",
          borderWidth: 1.5,
          borderRadius: 8,
        },
      ],
    }),
    [report]
  );

  const axisOptions = useMemo(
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
      title="Sales Analytics & Reports"
      subtitle="Daily, weekly, monthly, yearly & custom range revenue insights"
    >
      {loading || !report ? (
        <div className="glass-card p-12 text-center text-slate-400">
          Generating analytics report...
        </div>
      ) : (
        <>
          {/* Period Comparison Row */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Daily Sales (Today)</span>
                <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-blue-300">
                  {report.dailyStats.transactions} bills
                </span>
              </div>
              <p className="tabular-nums mt-2 text-xl font-bold text-cyan-300">
                {formatMoney(report.dailyStats.revenue, currency)}
              </p>
            </div>

            <div className="glass-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Weekly Sales (7 Days)</span>
                <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-blue-300">
                  {report.weeklyStats.transactions} bills
                </span>
              </div>
              <p className="tabular-nums mt-2 text-xl font-bold text-slate-50">
                {formatMoney(report.weeklyStats.revenue, currency)}
              </p>
            </div>

            <div className="glass-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Monthly Sales (This Month)</span>
                <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-blue-300">
                  {report.monthlyStats.transactions} bills
                </span>
              </div>
              <p className="tabular-nums mt-2 text-xl font-bold text-emerald-400">
                {formatMoney(report.monthlyStats.revenue, currency)}
              </p>
            </div>

            <div className="glass-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Yearly Sales (This Year)</span>
                <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-blue-300">
                  {report.yearlyStats.transactions} bills
                </span>
              </div>
              <p className="tabular-nums mt-2 text-xl font-bold text-amber-300">
                {formatMoney(report.yearlyStats.revenue, currency)}
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="glass-card mb-6 p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="mb-1.5 text-xs text-slate-400">Quick Report Period</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "daily", label: "Daily" },
                    { key: "weekly", label: "Weekly" },
                    { key: "monthly", label: "Monthly (30d)" },
                    { key: "yearly", label: "Yearly" },
                  ].map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => selectPreset(p.key)}
                      className={
                        activeRange === p.key
                          ? "btn-primary-glow px-3.5 py-2 text-xs"
                          : "btn-secondary-navy px-3.5 py-2 text-xs"
                      }
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={applyCustomRange}
                className="flex flex-wrap items-end gap-2"
              >
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="input-navy py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="input-navy py-2 text-xs"
                    required
                  />
                </div>
                <button type="submit" className="btn-primary-glow py-2 text-xs">
                  <CalendarCheck className="h-3.5 w-3.5" /> Apply Range
                </button>
              </form>
            </div>
          </div>

          {/* Range Summary KPIs */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Range Revenue"
              value={formatMoney(report.totalRevenue, currency)}
              icon={<Wallet className="h-5 w-5" />}
              accent="cyan"
            />
            <KpiCard
              label="Transactions"
              value={report.totalTransactions}
              icon={<Receipt className="h-5 w-5" />}
              accent="blue"
            />
            <KpiCard
              label="Estimated Gross Profit"
              value={formatMoney(report.totalProfit, currency)}
              icon={<TrendingUp className="h-5 w-5" />}
              accent="green"
            />
            <KpiCard
              label="Avg. Bill Value"
              value={formatMoney(report.averageOrderValue, currency)}
              icon={<Wallet className="h-5 w-5" />}
              accent="purple"
            />
          </div>

          {/* Charts */}
          <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-card p-5 lg:col-span-8">
              <h3 className="mb-4 text-sm font-bold text-slate-100">
                Revenue Trend ({report.startDate} to {report.endDate})
              </h3>
              <ChartCanvas type="line" data={trendData} options={axisOptions} />
            </div>

            <div className="glass-card p-5 lg:col-span-4">
              <h3 className="mb-4 text-sm font-bold text-slate-100">
                Payment Method Split
              </h3>
              <ChartCanvas
                type="doughnut"
                data={paymentData}
                options={{
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: { color: "#cbd5e1", padding: 16 },
                    },
                  },
                }}
              />
            </div>

            <div className="glass-card p-5 lg:col-span-6">
              <h3 className="mb-4 text-sm font-bold text-slate-100">
                Category Sales Comparison
              </h3>
              <ChartCanvas type="bar" data={categoryData} options={axisOptions} />
            </div>

            <div className="glass-card p-5 lg:col-span-6">
              <h3 className="mb-4 text-sm font-bold text-slate-100">
                Best-Selling Products (Units Sold)
              </h3>
              <ChartCanvas
                type="bar"
                data={topProductsData}
                options={{
                  indexAxis: "y",
                  plugins: { legend: { display: false } },
                  scales: {
                    x: {
                      beginAtZero: true,
                      grid: { color: "rgba(148, 163, 184, 0.12)" },
                      ticks: { color: "#94a3b8", stepSize: 1 },
                    },
                    y: { grid: { display: false }, ticks: { color: "#94a3b8" } },
                  },
                }}
              />
            </div>
          </div>

          {/* Product-Wise Analysis Table */}
          <div className="glass-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-blue-500/20 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-100">
                Product-Wise Sales Analysis
              </h3>
              <span className="text-xs text-slate-400">
                {report.totalItemsSold} total units sold
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-950/75 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3.5">Product ID</th>
                    <th className="px-4 py-3.5">Product Name</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5 text-right">Units Sold</th>
                    <th className="px-4 py-3.5 text-right">Revenue</th>
                    <th className="px-4 py-3.5 text-right">Est. Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-500/10">
                  {report.productAnalysis.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No sales recorded in the selected date range.
                      </td>
                    </tr>
                  ) : (
                    report.productAnalysis.map((row) => (
                      <tr key={row.productCode} className="hover:bg-blue-500/5">
                        <td className="px-4 py-3.5">
                          <code className="text-xs text-cyan-300">{row.productCode}</code>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-100">
                          {row.productName}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-medium text-blue-300">
                            {row.categoryName}
                          </span>
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-right font-semibold text-slate-100">
                          {row.quantitySold}
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-right text-slate-100">
                          {formatMoney(row.revenue, currency)}
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-right font-semibold text-emerald-400">
                          {formatMoney(row.profit, currency)}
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

export default function AnalyticsPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Sales Analytics & Reports">
          <div className="glass-card p-12 text-center text-slate-400">
            Loading analytics...
          </div>
        </AppShell>
      }
    >
      <AnalyticsContent />
    </Suspense>
  );
}
