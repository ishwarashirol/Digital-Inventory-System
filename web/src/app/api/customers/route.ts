import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { round2 } from "@/lib/format";

export async function GET(request: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const keyword = (searchParams.get("keyword") ?? "").trim().toLowerCase();

  const [customers, sales] = await Promise.all([
    prisma.customer.findMany({ orderBy: { id: "desc" } }),
    prisma.sale.findMany({ select: { customerId: true, totalAmount: true } }),
  ]);

  const orderCounts = new Map<number, number>();
  const totalSpentMap = new Map<number, number>();
  for (const s of sales) {
    if (s.customerId !== null) {
      orderCounts.set(s.customerId, (orderCounts.get(s.customerId) ?? 0) + 1);
      totalSpentMap.set(
        s.customerId,
        round2((totalSpentMap.get(s.customerId) ?? 0) + s.totalAmount)
      );
    }
  }

  const enriched = customers
    .filter(
      (c) =>
        !keyword ||
        c.fullName.toLowerCase().includes(keyword) ||
        c.phoneNumber.toLowerCase().includes(keyword) ||
        c.email.toLowerCase().includes(keyword) ||
        c.customerCode.toLowerCase().includes(keyword)
    )
    .map((c) => ({
      ...c,
      orderCount: orderCounts.get(c.id) ?? 0,
      totalSpent: totalSpentMap.get(c.id) ?? 0,
    }));

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const phoneNumber = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";

    if (!fullName || !phoneNumber) {
      return NextResponse.json(
        { error: "Full name and phone number are required." },
        { status: 400 }
      );
    }

    const totalCustomers = await prisma.customer.count();
    let seq = totalCustomers + 1001;
    let customerCode = `CUST-${seq}`;
    while (await prisma.customer.findUnique({ where: { customerCode } })) {
      seq += 1;
      customerCode = `CUST-${seq}`;
    }

    const created = await prisma.customer.create({
      data: {
        customerCode,
        fullName,
        phoneNumber,
        email,
        address,
      },
    });

    return NextResponse.json({ ...created, orderCount: 0, totalSpent: 0 }, { status: 201 });
  } catch (err) {
    console.error("Create customer error:", err);
    return NextResponse.json({ error: "Unable to create customer." }, { status: 500 });
  }
}
