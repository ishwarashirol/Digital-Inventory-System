import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getCurrentSession } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const session = await getCurrentSession();
  const [settings, admin, categories] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
    session
      ? prisma.admin.findUnique({
          where: { id: session.adminId },
          select: { id: true, username: true, fullName: true, email: true, role: true },
        })
      : null,
    prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    }),
  ]);
  return NextResponse.json({ settings, admin, categories });
}

export async function PUT(request: NextRequest) {
  try {
    await ensureSeeded();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    if (body.action === "store") {
      const storeName = typeof body.storeName === "string" ? body.storeName.trim() : "";
      const currencySymbol = typeof body.currencySymbol === "string" ? body.currencySymbol.trim() : "";
      const defaultTaxRate = Number(body.defaultTaxRate);

      if (!storeName || !currencySymbol) {
        return NextResponse.json(
          { error: "Store name and currency symbol are required." },
          { status: 400 }
        );
      }
      if (!Number.isFinite(defaultTaxRate) || defaultTaxRate < 0 || defaultTaxRate > 100) {
        return NextResponse.json(
          { error: "Default GST/Tax rate must be between 0 and 100." },
          { status: 400 }
        );
      }

      const updated = await prisma.storeSettings.update({
        where: { id: 1 },
        data: {
          storeName,
          tagline: typeof body.tagline === "string" ? body.tagline.trim() : "",
          address: typeof body.address === "string" ? body.address.trim() : "",
          phone: typeof body.phone === "string" ? body.phone.trim() : "",
          email: typeof body.email === "string" ? body.email.trim() : "",
          taxId: typeof body.taxId === "string" ? body.taxId.trim() : "",
          defaultTaxRate,
          currencySymbol,
        },
      });
      return NextResponse.json({ success: true, settings: updated });
    }

    if (body.action === "profile") {
      const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim() : "";
      if (!fullName) {
        return NextResponse.json({ error: "Full name is required." }, { status: 400 });
      }
      const updated = await prisma.admin.update({
        where: { id: session.adminId },
        data: { fullName, email },
        select: { id: true, username: true, fullName: true, email: true, role: true },
      });
      return NextResponse.json({ success: true, admin: updated });
    }

    if (body.action === "password") {
      const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

      if (!currentPassword) {
        return NextResponse.json({ error: "Current password is required." }, { status: 400 });
      }
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      if (newPassword !== confirmPassword) {
        return NextResponse.json(
          { error: "New password and confirmation do not match." },
          { status: 400 }
        );
      }

      const admin = await prisma.admin.findUnique({ where: { id: session.adminId } });
      if (!admin || !verifyPassword(currentPassword, admin.passwordHash)) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }

      await prisma.admin.update({
        where: { id: session.adminId },
        data: { passwordHash: hashPassword(newPassword) },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid settings action." }, { status: 400 });
  } catch (err) {
    console.error("Settings update error:", err);
    return NextResponse.json({ error: "Unable to update settings." }, { status: 500 });
  }
}
