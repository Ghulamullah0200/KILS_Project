import { execSync } from "node:child_process";

// Ensure Prisma CLI has DIRECT_URL even when a Vercel Postgres / Prisma Postgres
// integration only provisions DATABASE_URL and POSTGRES_URL.
if (!process.env.DIRECT_URL) {
  process.env.DIRECT_URL =
    process.env.POSTGRES_URL ||
    process.env.PRISMA_DATABASE_URL ||
    process.env.DATABASE_URL ||
    "";
}

if (!process.env.DATABASE_URL && process.env.POSTGRES_URL) {
  process.env.DATABASE_URL = process.env.POSTGRES_URL;
}

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: "inherit", env: process.env });
}

run("npx prisma generate");
run("npx prisma migrate deploy");

if (process.env.SEED_DEMO === "true") {
  console.log("SEED_DEMO=true detected; running idempotent demo seed...");
  run("npx tsx prisma/seed.ts");
}

run("npx next build");
