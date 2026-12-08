import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getStockStatus } from "@/lib/format";

export async function GET(request: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const keyword = (searchParams.get("keyword") ?? "").trim().toLowerCase();
  const categoryIdParam = searchParams.get("categoryId");
  const stockFilter = (searchParams.get("stockFilter") ?? "ALL").toUpperCase();

  const categoryId = categoryIdParam && categoryIdParam !== "" ? Number(categoryIdParam) : null;

  const allProducts = await prisma.product.findMany({
    include: { category: true },
    orderBy: { id: "desc" },
  });

  const filtered = allProducts.filter((p) => {
    const matchesKeyword =
      !keyword ||
      p.name.toLowerCase().includes(keyword) ||
      p.productCode.toLowerCase().includes(keyword);
    const matchesCategory = categoryId === null || p.categoryId === categoryId;
    if (!matchesKeyword || !matchesCategory) return false;

    const status = getStockStatus(p.availableQuantity, p.minimumStockLevel);
    if (stockFilter === "OUT_OF_STOCK") return status === "OUT_OF_STOCK";
    if (stockFilter === "LOW_STOCK") return status === "LOW_STOCK";
    if (stockFilter === "ALERT") return status !== "IN_STOCK";
    if (stockFilter === "IN_STOCK") return status === "IN_STOCK";
    return true;
  });

  // Suggest next unique Product ID
  let seq = allProducts.length + 1001;
  const existingCodes = new Set(allProducts.map((p) => p.productCode.toUpperCase()));
  while (existingCodes.has(`PRD-${seq}`)) {
    seq += 1;
  }

  return NextResponse.json({
    products: filtered,
    suggestedProductCode: `PRD-${seq}`,
  });
}

export async function POST(request: NextRequest) {
  try {
    await ensureSeeded();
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

    const existingCode = await prisma.product.findUnique({ where: { productCode } });
    if (existingCode) {
      return NextResponse.json(
        { error: `Duplicate Product ID: '${productCode}' already exists.` },
        { status: 409 }
      );
    }

    const created = await prisma.product.create({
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

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("Create product error:", err);
    return NextResponse.json({ error: "Unable to create product." }, { status: 500 });
  }
}
