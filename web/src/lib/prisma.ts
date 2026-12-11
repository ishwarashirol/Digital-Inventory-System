import { PrismaClient } from "@prisma/client";

function normalizeDatabaseUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const match = raw.match(/(postgres(?:ql)?:\/\/[^\s'"]+)/i);
  if (match) return match[1];
  return raw.trim().replace(/^['"]|['"]$/g, "");
}

const cleanUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);
if (cleanUrl) {
  process.env.DATABASE_URL = cleanUrl;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(cleanUrl ? { datasourceUrl: cleanUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
