import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const saleId = Number(id);
  if (!Number.isInteger(saleId)) {
    return NextResponse.json({ error: "Invalid invoice ID." }, { status: 400 });
  }

  const [sale, settings] = await Promise.all([
    prisma.sale.findUnique({
      where: { id: saleId },
      include: { items: true, customer: true },
    }),
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
  ]);

  if (!sale) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  return NextResponse.json({ sale, settings });
}
