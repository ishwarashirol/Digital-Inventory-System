import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const catId = Number(id);
  if (!Number.isInteger(catId)) {
    return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });
  }

  const productCount = await prisma.product.count({ where: { categoryId: catId } });
  if (productCount > 0) {
    return NextResponse.json(
      { error: "Cannot delete category because products are assigned to it." },
      { status: 409 }
    );
  }

  await prisma.category.delete({ where: { id: catId } });
  return NextResponse.json({ success: true });
}
