import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { round2 } from "@/lib/format";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const customerId = Number(id);
  if (!Number.isInteger(customerId)) {
    return NextResponse.json({ error: "Invalid customer ID." }, { status: 400 });
  }

  const [customer, purchases, settings] = await Promise.all([
    prisma.customer.findUnique({ where: { id: customerId } }),
    prisma.sale.findMany({
      where: { customerId },
      include: { items: true },
      orderBy: { saleDate: "desc" },
    }),
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
  ]);

  if (!customer) {
    return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  }

  const totalSpent = round2(purchases.reduce((sum, s) => sum + s.totalAmount, 0));
  return NextResponse.json({ customer, purchases, totalSpent, settings });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const customerId = Number(id);
    if (!Number.isInteger(customerId)) {
      return NextResponse.json({ error: "Invalid customer ID." }, { status: 400 });
    }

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

    const updated = await prisma.customer.update({
      where: { id: customerId },
      data: { fullName, phoneNumber, email, address },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("Update customer error:", err);
    return NextResponse.json({ error: "Unable to update customer." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const customerId = Number(id);
  if (!Number.isInteger(customerId)) {
    return NextResponse.json({ error: "Invalid customer ID." }, { status: 400 });
  }

  const salesCount = await prisma.sale.count({ where: { customerId } });
  if (salesCount > 0) {
    return NextResponse.json(
      { error: "Cannot delete customer because they have recorded sales invoices." },
      { status: 409 }
    );
  }

  await prisma.customer.delete({ where: { id: customerId } });
  return NextResponse.json({ success: true });
}
