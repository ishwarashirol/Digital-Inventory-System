import { execSync } from "node:child_process";

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

run("npx prisma generate");

const dbUrl = process.env.DATABASE_URL || "";
if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
  console.log("PostgreSQL DATABASE_URL detected. Syncing Prisma schema...");
  run("npx prisma db push --skip-generate");
} else {
  console.log("Skipping prisma db push (no PostgreSQL DATABASE_URL set at build time).");
}

run("npx next build");
