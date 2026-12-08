import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { round2 } from "@/lib/format";

export async function GET(request: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const range = (searchParams.get("range") ?? "monthly").toLowerCase();
  const startParam = searchParams.get("startDate");
  const endParam = searchParams.get("endDate");

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  let startDate: Date;
  let endDate: Date;

  if (startParam && endParam) {
    startDate = new Date(`${startParam}T00:00:00.000`);
    endDate = new Date(`${endParam}T23:59:59.999`);
  } else if (range === "daily") {
    startDate = new Date(todayStart);
    endDate = new Date(todayEnd);
  } else if (range === "weekly") {
    startDate = new Date(todayStart);
    startDate.setDate(startDate.getDate() - 6);
    endDate = new Date(todayEnd);
  } else if (range === "yearly") {
    startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    endDate = new Date(todayEnd);
  } else {
    startDate = new Date(todayStart);
    startDate.setDate(startDate.getDate() - 29);
    endDate = new Date(todayEnd);
  }

  if (startDate > endDate) {
    const tmp = startDate;
    startDate = endDate;
    endDate = tmp;
  }

  const [allSales, settings] = await Promise.all([
    prisma.sale.findMany({
      include: { items: { include: { product: { include: { category: true } } } } },
      orderBy: { saleDate: "asc" },
    }),
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
  ]);

  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 6);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const yearStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);

  const periodStats = (from: Date, to: Date) => {
    const subset = allSales.filter((s) => s.saleDate >= from && s.saleDate <= to);
    return {
      revenue: round2(subset.reduce((sum, s) => sum + s.totalAmount, 0)),
      transactions: subset.length,
    };
  };

  const dailyStats = periodStats(todayStart, todayEnd);
  const weeklyStats = periodStats(weekStart, todayEnd);
  const monthlyStats = periodStats(monthStart, todayEnd);
  const yearlyStats = periodStats(yearStart, todayEnd);

  const rangeSales = allSales.filter((s) => s.saleDate >= startDate && s.saleDate <= endDate);

  let totalRevenue = 0;
  let totalTax = 0;
  let totalProfit = 0;
  let totalItemsSold = 0;

  const paymentTotals: Record<string, number> = { CASH: 0, UPI: 0, CARD: 0 };
  const paymentCounts: Record<string, number> = { CASH: 0, UPI: 0, CARD: 0 };
  const categoryRevenue = new Map<string, number>();
  const productMap = new Map<
    string,
    {
      productCode: string;
      productName: string;
      categoryName: string;
      quantitySold: number;
      revenue: number;
      profit: number;
    }
  >();

  for (const sale of rangeSales) {
    totalRevenue = round2(totalRevenue + sale.totalAmount);
    totalTax = round2(totalTax + sale.taxAmount);
    paymentTotals[sale.paymentMethod] = round2(
      (paymentTotals[sale.paymentMethod] ?? 0) + sale.totalAmount
    );
    paymentCounts[sale.paymentMethod] = (paymentCounts[sale.paymentMethod] ?? 0) + 1;

    for (const item of sale.items) {
      totalItemsSold += item.quantity;
      const cost = item.purchasePrice * item.quantity;
      const itemProfit = round2(item.lineTotal - cost);
      totalProfit = round2(totalProfit + itemProfit);

      const catName = item.product?.category?.name ?? "General";
      categoryRevenue.set(catName, round2((categoryRevenue.get(catName) ?? 0) + item.lineTotal));

      const existing = productMap.get(item.productCode) ?? {
        productCode: item.productCode,
        productName: item.productName,
        categoryName: catName,
        quantitySold: 0,
        revenue: 0,
        profit: 0,
      };
      existing.quantitySold += item.quantity;
      existing.revenue = round2(existing.revenue + item.lineTotal);
      existing.profit = round2(existing.profit + itemProfit);
      productMap.set(item.productCode, existing);
    }
  }

  const totalTransactions = rangeSales.length;
  const averageOrderValue =
    totalTransactions > 0 ? round2(totalRevenue / totalTransactions) : 0;

  const productAnalysis = Array.from(productMap.values()).sort((a, b) => b.revenue - a.revenue);
  const bestSellingProducts = Array.from(productMap.values())
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, 6);

  // Trend series (daily if <= 45 days, else monthly)
  const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const trendLabels: string[] = [];
  const trendRevenue: number[] = [];

  if (diffDays <= 45) {
    const dayMap = new Map<string, number>();
    const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const endCursor = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
    while (cursor <= endCursor) {
      dayMap.set(cursor.toISOString().slice(0, 10), 0);
      cursor.setDate(cursor.getDate() + 1);
    }
    for (const s of rangeSales) {
      const k = s.saleDate.toISOString().slice(0, 10);
      if (dayMap.has(k)) dayMap.set(k, round2((dayMap.get(k) ?? 0) + s.totalAmount));
    }
    dayMap.forEach((val, key) => {
      const d = new Date(`${key}T00:00:00`);
      trendLabels.push(d.toLocaleDateString(undefined, { day: "2-digit", month: "short" }));
      trendRevenue.push(val);
    });
  } else {
    const monthMap = new Map<string, number>();
    const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    const endMonth = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
    while (cursor <= endMonth) {
      const k = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
      monthMap.set(k, 0);
      cursor.setMonth(cursor.getMonth() + 1);
    }
    for (const s of rangeSales) {
      const k = `${s.saleDate.getFullYear()}-${String(s.saleDate.getMonth() + 1).padStart(2, "0")}`;
      if (monthMap.has(k)) monthMap.set(k, round2((monthMap.get(k) ?? 0) + s.totalAmount));
    }
    monthMap.forEach((val, key) => {
      const [yr, mo] = key.split("-").map(Number);
      const d = new Date(yr, mo - 1, 1);
      trendLabels.push(d.toLocaleDateString(undefined, { month: "short", year: "2-digit" }));
      trendRevenue.push(val);
    });
  }

  return NextResponse.json({
    startDate: startDate.toISOString().slice(0, 10),
    endDate: endDate.toISOString().slice(0, 10),
    dailyStats,
    weeklyStats,
    monthlyStats,
    yearlyStats,
    totalRevenue,
    totalTax,
    totalProfit,
    totalTransactions,
    totalItemsSold,
    averageOrderValue,
    trendLabels,
    trendRevenue,
    paymentLabels: ["Cash", "UPI", "Card"],
    paymentValues: [paymentTotals.CASH, paymentTotals.UPI, paymentTotals.CARD],
    paymentCounts: [paymentCounts.CASH, paymentCounts.UPI, paymentCounts.CARD],
    categoryLabels: Array.from(categoryRevenue.keys()),
    categoryValues: Array.from(categoryRevenue.values()),
    bestSellingProducts,
    productAnalysis,
    settings,
  });
}
