import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId)) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    const body = await request.json();
    const productCode = typeof body.productCode === "string" ? body.productCode.trim().toUpperCase() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const categoryId = Number(body.categoryId);
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const purchasePrice = Number(body.purchasePrice);
    const sellingPrice = Number(body.sellingPrice);
    const availableQuantity = Number(body.availableQuantity);
    const minimumStockLevel = Number(body.minimumStockLevel);

    if (!productCode || !name || !Number.isInteger(categoryId)) {
      return NextResponse.json(
        { error: "Product ID, Product Name, and Category are required." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
      return NextResponse.json({ error: "Purchase price cannot be negative." }, { status: 400 });
    }
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      return NextResponse.json({ error: "Selling price must be greater than 0." }, { status: 400 });
    }
    if (!Number.isInteger(availableQuantity) || availableQuantity < 0) {
      return NextResponse.json({ error: "Available quantity cannot be negative." }, { status: 400 });
    }
    if (!Number.isInteger(minimumStockLevel) || minimumStockLevel < 0) {
      return NextResponse.json({ error: "Minimum stock level cannot be negative." }, { status: 400 });
    }

    const dup = await prisma.product.findUnique({ where: { productCode } });
    if (dup && dup.id !== productId) {
      return NextResponse.json(
        { error: `Duplicate Product ID: '${productCode}' belongs to another product.` },
        { status: 409 }
      );
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: {
        productCode,
        name,
        categoryId,
        description,
        purchasePrice,
        sellingPrice,
        availableQuantity,
        minimumStockLevel,
      },
      include: { category: true },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("Update product error:", err);
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId)) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  const saleRefs = await prisma.saleItem.count({ where: { productId } });
  if (saleRefs > 0) {
    return NextResponse.json(
      {
        error:
          "Cannot delete this product because it appears in completed sales invoices. Adjust its stock to 0 instead.",
      },
      { status: 409 }
    );
  }

  await prisma.product.delete({ where: { id: productId } });
  return NextResponse.json({ success: true });
}
