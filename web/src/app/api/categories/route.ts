import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json(categories);
}

export async function POST(request: NextRequest) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";

    if (!name) {
      return NextResponse.json({ error: "Category name is required." }, { status: 400 });
    }

    const existing = await prisma.category.findFirst({
      where: { name: { equals: name } },
    });
    if (existing && existing.name.toLowerCase() === name.toLowerCase()) {
      return NextResponse.json(
        { error: `Category '${name}' already exists.` },
        { status: 400 }
      );
    }

    const created = await prisma.category.create({ data: { name, description } });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("Create category error:", err);
    return NextResponse.json({ error: "Could not create category." }, { status: 500 });
  }
}
