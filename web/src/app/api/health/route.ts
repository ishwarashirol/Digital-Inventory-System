import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database connection failed";
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        message,
        hint: "Set DATABASE_URL (PostgreSQL / Neon) in Vercel Environment Variables and redeploy.",
      },
      { status: 503 }
    );
  }
}
