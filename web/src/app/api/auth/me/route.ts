import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [admin, settings, allProducts] = await Promise.all([
    prisma.admin.findUnique({
      where: { id: session.adminId },
      select: { id: true, username: true, fullName: true, email: true, role: true },
    }),
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
    prisma.product.findMany({ select: { availableQuantity: true, minimumStockLevel: true } }),
  ]);

  const lowStockAlertCount = allProducts.filter(
    (p) => p.availableQuantity <= p.minimumStockLevel
  ).length;

  return NextResponse.json({ admin, settings, lowStockAlertCount });
}
