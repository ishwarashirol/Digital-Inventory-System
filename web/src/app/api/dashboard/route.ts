import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { round2 } from "@/lib/format";

export async function GET() {
  await ensureSeeded();

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 6);

  const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);

  const [products, customerCount, allSales, settings] = await Promise.all([
    prisma.product.findMany({ include: { category: true }, orderBy: { availableQuantity: "asc" } }),
    prisma.customer.count(),
    prisma.sale.findMany({
      include: { items: true },
      orderBy: { saleDate: "desc" },
    }),
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
  ]);

  const totalProducts = products.length;
  const totalStockQuantity = products.reduce((sum, p) => sum + p.availableQuantity, 0);
  const lowStockProducts = products.filter((p) => p.availableQuantity <= p.minimumStockLevel);
  const lowStockCount = lowStockProducts.length;
  const outOfStockCount = products.filter((p) => p.availableQuantity <= 0).length;

  let todaySalesCount = 0;
  let todayRevenue = 0;
  let totalRevenue = 0;

  // Weekly buckets (last 7 days)
  const weeklyMap = new Map<string, number>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    weeklyMap.set(key, 0);
  }

  // Monthly buckets (last 6 months)
  const monthlyMap = new Map<string, number>();
  for (let i = 0; i < 6; i++) {
    const d = new Date(sixMonthsStart.getFullYear(), sixMonthsStart.getMonth() + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, 0);
  }

  // Best sellers map
  const bestSellerMap = new Map<
    string,
    { productCode: string; productName: string; quantitySold: number; revenue: number }
  >();

  for (const sale of allSales) {
    totalRevenue += sale.totalAmount;
    if (sale.saleDate >= todayStart && sale.saleDate <= todayEnd) {
      todaySalesCount += 1;
      todayRevenue += sale.totalAmount;
    }

    const dayKey = sale.saleDate.toISOString().slice(0, 10);
    if (weeklyMap.has(dayKey)) {
      weeklyMap.set(dayKey, (weeklyMap.get(dayKey) ?? 0) + sale.totalAmount);
    }

    const monthKey = `${sale.saleDate.getFullYear()}-${String(sale.saleDate.getMonth() + 1).padStart(2, "0")}`;
    if (monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, (monthlyMap.get(monthKey) ?? 0) + sale.totalAmount);
    }

    for (const item of sale.items) {
      const existing = bestSellerMap.get(item.productCode) ?? {
        productCode: item.productCode,
        productName: item.productName,
        quantitySold: 0,
        revenue: 0,
      };
      existing.quantitySold += item.quantity;
      existing.revenue = round2(existing.revenue + item.lineTotal);
      bestSellerMap.set(item.productCode, existing);
    }
  }

  const weeklyLabels: string[] = [];
  const weeklyRevenue: number[] = [];
  weeklyMap.forEach((val, key) => {
    const d = new Date(`${key}T00:00:00`);
    weeklyLabels.push(d.toLocaleDateString(undefined, { day: "2-digit", month: "short" }));
    weeklyRevenue.push(round2(val));
  });

  const monthlyLabels: string[] = [];
  const monthlyRevenue: number[] = [];
  monthlyMap.forEach((val, key) => {
    const [yr, mo] = key.split("-").map(Number);
    const d = new Date(yr, mo - 1, 1);
    monthlyLabels.push(d.toLocaleDateString(undefined, { month: "short", year: "numeric" }));
    monthlyRevenue.push(round2(val));
  });

  const bestSellingProducts = Array.from(bestSellerMap.values())
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, 5);

  return NextResponse.json({
    totalProducts,
    totalStockQuantity,
    todaySalesCount,
    todayRevenue: round2(todayRevenue),
    totalRevenue: round2(totalRevenue),
    lowStockCount,
    outOfStockCount,
    totalCustomers: customerCount,
    weeklyLabels,
    weeklyRevenue,
    monthlyLabels,
    monthlyRevenue,
    bestSellingProducts,
    lowStockProducts,
    recentSales: allSales.slice(0, 8),
    settings,
  });
}
