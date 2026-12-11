import { execSync } from "node:child_process";

function normalizeDatabaseUrl(raw) {
  if (!raw) return "";
  const match = raw.match(/(postgres(?:ql)?:\/\/[^\s'"]+)/i);
  if (match) return match[1];
  return raw.trim().replace(/^['"]|['"]$/g, "");
}

function isPlaceholderUrl(url) {
  return (
    url.includes("ep-xxxx.aws.neon.tech") ||
    url.includes("USER:PASSWORD@HOST") ||
    url.includes(":PASSWORD@")
  );
}

function run(cmd, env = process.env) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: "inherit", env });
}

const cleanDbUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);
const buildEnv = cleanDbUrl ? { ...process.env, DATABASE_URL: cleanDbUrl } : process.env;

run("npx prisma generate", buildEnv);

if (!cleanDbUrl) {
  console.log(
    "Warning: Skipping prisma db push because DATABASE_URL is not set."
  );
} else if (isPlaceholderUrl(cleanDbUrl)) {
  console.error(
    "\n[CONFIG ERROR] Your Vercel DATABASE_URL is still using an example placeholder (ep-xxxx.aws.neon.tech or PASSWORD).\n" +
      "Please copy your REAL PostgreSQL connection string from https://console.neon.tech -> Connect,\n" +
      "paste it into Vercel -> Settings -> Environment Variables -> DATABASE_URL, and Redeploy.\n"
  );
  process.exit(1);
} else if (cleanDbUrl.startsWith("postgres://") || cleanDbUrl.startsWith("postgresql://")) {
  console.log("PostgreSQL DATABASE_URL detected. Syncing Prisma schema...");
  try {
    run("npx prisma db push --skip-generate", buildEnv);
  } catch {
    console.error(
      "\n[DATABASE ERROR] Could not connect to your PostgreSQL server during `prisma db push`.\n" +
        "Double-check your DATABASE_URL in Vercel -> Settings -> Environment Variables (copied from console.neon.tech -> Connect).\n"
    );
    process.exit(1);
  }
} else {
  console.log(
    "Warning: Skipping prisma db push because DATABASE_URL does not start with postgresql:// or postgres://."
  );
}

run("npx next build", buildEnv);
