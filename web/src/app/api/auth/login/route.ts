import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export async function POST(request: NextRequest) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    const admin = await prisma.admin.findUnique({ where: { username } });
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      adminId: admin.id,
      username: admin.username,
      fullName: admin.fullName,
      role: admin.role,
    });

    const response = NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        username: admin.username,
        fullName: admin.fullName,
        email: admin.email,
      },
    });

    const isHttps =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: isHttps,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    const message = err instanceof Error ? err.message : "";
    if (
      message.includes("protocol") ||
      message.includes("DATABASE_URL") ||
      message.includes("Environment variable not found")
    ) {
      return NextResponse.json(
        {
          error:
            "Database is not configured on Vercel. Set DATABASE_URL to your Neon postgresql:// URL in Vercel Environment Variables and redeploy.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
