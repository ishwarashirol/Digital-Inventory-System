import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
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

    const updated = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new Error("NOT_FOUND:Product not found.");
      }

      if (typeof body.delta === "number") {
        if (!Number.isInteger(body.delta)) {
          throw new Error("BAD_REQUEST:Stock delta must be an integer.");
        }
        const nextQty = product.availableQuantity + body.delta;
        if (nextQty < 0) {
          throw new Error(
            `BAD_REQUEST:Cannot reduce stock below zero. Available stock for '${product.name}' is ${product.availableQuantity}.`
          );
        }
        return tx.product.update({
          where: { id: productId },
          data: { availableQuantity: nextQty },
          include: { category: true },
        });
      }

      const availableQuantity = Number(body.availableQuantity);
      const minimumStockLevel = Number(body.minimumStockLevel);
      const purchasePrice = Number(body.purchasePrice);
      const sellingPrice = Number(body.sellingPrice);

      if (!Number.isInteger(availableQuantity) || availableQuantity < 0) {
        throw new Error("BAD_REQUEST:Available quantity cannot be negative.");
      }
      if (!Number.isInteger(minimumStockLevel) || minimumStockLevel < 0) {
        throw new Error("BAD_REQUEST:Minimum stock level cannot be negative.");
      }
      if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
        throw new Error("BAD_REQUEST:Purchase price cannot be negative.");
      }
      if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
        throw new Error("BAD_REQUEST:Selling price must be greater than 0.");
      }

      return tx.product.update({
        where: { id: productId },
        data: {
          availableQuantity,
          minimumStockLevel,
          purchasePrice,
          sellingPrice,
        },
        include: { category: true },
      });
    });

    return NextResponse.json(updated);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("NOT_FOUND:")) {
      return NextResponse.json({ error: msg.replace("NOT_FOUND:", "") }, { status: 404 });
    }
    if (msg.startsWith("BAD_REQUEST:")) {
      return NextResponse.json({ error: msg.replace("BAD_REQUEST:", "") }, { status: 400 });
    }
    console.error("Stock adjust error:", err);
    return NextResponse.json({ error: "Unable to adjust stock." }, { status: 500 });
  }
}
