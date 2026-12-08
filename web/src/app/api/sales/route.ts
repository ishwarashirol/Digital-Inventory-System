import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { round2 } from "@/lib/format";

async function generateInvoiceNumber(): Promise<string> {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate()
  ).padStart(2, "0")}`;
  let seq = (await prisma.sale.count()) + 1;
  let candidate = `INV-${datePart}-${String(seq).padStart(4, "0")}`;
  while (await prisma.sale.findUnique({ where: { invoiceNumber: candidate } })) {
    seq += 1;
    candidate = `INV-${datePart}-${String(seq).padStart(4, "0")}`;
  }
  return candidate;
}

export async function GET(request: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const invoice = (searchParams.get("invoice") ?? "").trim().toLowerCase();
  const fromDate = searchParams.get("fromDate");
  const toDate = searchParams.get("toDate");
  const paymentMethod = (searchParams.get("paymentMethod") ?? "").trim().toUpperCase();

  const start = fromDate ? new Date(`${fromDate}T00:00:00.000`) : null;
  const end = toDate ? new Date(`${toDate}T23:59:59.999`) : null;

  const [allSales, nextInvoiceNumber] = await Promise.all([
    prisma.sale.findMany({
      include: { items: true, customer: true },
      orderBy: { saleDate: "desc" },
    }),
    generateInvoiceNumber(),
  ]);

  const filtered = allSales.filter((s) => {
    const matchesKeyword =
      !invoice ||
      s.invoiceNumber.toLowerCase().includes(invoice) ||
      s.customerName.toLowerCase().includes(invoice);
    const matchesStart = !start || s.saleDate >= start;
    const matchesEnd = !end || s.saleDate <= end;
    const matchesPm = !paymentMethod || s.paymentMethod === paymentMethod;
    return matchesKeyword && matchesStart && matchesEnd && matchesPm;
  });

  const filteredTotal = round2(filtered.reduce((sum, s) => sum + s.totalAmount, 0));

  return NextResponse.json({
    sales: filtered,
    filteredTotal,
    nextInvoiceNumber,
  });
}

export async function POST(request: NextRequest) {
  try {
    await ensureSeeded();
    const body = await request.json();

    const itemsInput: { productId: number; quantity: number }[] = Array.isArray(body.items)
      ? body.items
      : [];
    const paymentMethod =
      typeof body.paymentMethod === "string" ? body.paymentMethod.toUpperCase() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";

    if (itemsInput.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty. Please add at least one product." },
        { status: 400 }
      );
    }

    if (!["CASH", "UPI", "CARD"].includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Please select a valid payment method (Cash, UPI, or Card)." },
        { status: 400 }
      );
    }

    const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    const taxRate =
      body.taxRate !== undefined && body.taxRate !== null
        ? Number(body.taxRate)
        : settings?.defaultTaxRate ?? 5;

    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      return NextResponse.json(
        { error: "GST/Tax rate must be between 0% and 100%." },
        { status: 400 }
      );
    }

    // Merge duplicate product rows cleanly
    const mergedMap = new Map<number, number>();
    for (const row of itemsInput) {
      const pid = Number(row.productId);
      const qty = Number(row.quantity);
      if (!Number.isInteger(pid) || !Number.isInteger(qty) || qty <= 0) {
        return NextResponse.json(
          { error: "All cart items must have a valid product and quantity of at least 1." },
          { status: 400 }
        );
      }
      mergedMap.set(pid, (mergedMap.get(pid) ?? 0) + qty);
    }

    const customerId =
      body.customerId !== undefined && body.customerId !== null && body.customerId !== ""
        ? Number(body.customerId)
        : null;

    const invoiceNumber = await generateInvoiceNumber();

    const savedSale = await prisma.$transaction(async (tx) => {
      let customerName = "Walk-in Customer";
      if (customerId !== null) {
        const customer = await tx.customer.findUnique({ where: { id: customerId } });
        if (!customer) {
          throw new Error("BAD_REQUEST:Selected customer not found.");
        }
        customerName = customer.fullName;
      }

      let subtotal = 0;
      const saleItemsData: {
        productId: number;
        productCode: string;
        productName: string;
        quantity: number;
        purchasePrice: number;
        unitPrice: number;
        lineTotal: number;
      }[] = [];

      for (const [productId, qty] of mergedMap.entries()) {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product) {
          throw new Error(`BAD_REQUEST:Product not found (ID: ${productId}).`);
        }
        if (product.availableQuantity < qty) {
          throw new Error(
            `BAD_REQUEST:Insufficient stock for '${product.name}'. Available: ${product.availableQuantity}, Requested: ${qty}.`
          );
        }

        // Atomic conditional update to prevent race-condition oversells
        const updated = await tx.product.updateMany({
          where: { id: productId, availableQuantity: { gte: qty } },
          data: { availableQuantity: { decrement: qty } },
        });
        if (updated.count === 0) {
          throw new Error(
            `BAD_REQUEST:Insufficient stock for '${product.name}' due to concurrent update.`
          );
        }

        const lineTotal = round2(product.sellingPrice * qty);
        subtotal = round2(subtotal + lineTotal);

        saleItemsData.push({
          productId: product.id,
          productCode: product.productCode,
          productName: product.name,
          quantity: qty,
          purchasePrice: product.purchasePrice,
          unitPrice: product.sellingPrice,
          lineTotal,
        });
      }

      const taxAmount = round2((subtotal * taxRate) / 100);
      const totalAmount = round2(subtotal + taxAmount);

      return tx.sale.create({
        data: {
          invoiceNumber,
          customerId,
          customerName,
          saleDate: new Date(),
          subtotal,
          taxRate: round2(taxRate),
          taxAmount,
          totalAmount,
          paymentMethod,
          notes,
          items: { create: saleItemsData },
        },
        include: { items: true, customer: true },
      });
    });

    return NextResponse.json(
      {
        success: true,
        sale: savedSale,
        saleId: savedSale.id,
        invoiceNumber: savedSale.invoiceNumber,
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("BAD_REQUEST:")) {
      return NextResponse.json({ error: msg.replace("BAD_REQUEST:", "") }, { status: 400 });
    }
    console.error("Checkout error:", err);
    return NextResponse.json(
      { error: "Unable to complete checkout transaction." },
      { status: 500 }
    );
  }
}
