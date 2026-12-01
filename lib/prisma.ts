import { PrismaClient } from "@prisma/client";

// Supabase's direct connection (db.<ref>.supabase.co:5432) is IPv6-only and is
// NOT reachable from Vercel's IPv4 serverless functions. If DATABASE_URL points
// at that direct host, rewrite it to the IPv4 "transaction pooler" endpoint so
// runtime queries work on Vercel. Only the password/ref come from the env var —
// nothing secret is hard-coded here. A pooler URL (or any non-direct URL) is
// passed through unchanged, so setting the pooler string directly also works.
function runtimeDbUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return raw;
  const m = raw.match(
    /^postgres(?:ql)?:\/\/postgres:([^@]+)@db\.([a-z0-9]+)\.supabase\.co:5432\/postgres/i
  );
  if (!m) return raw;
  const [, password, ref] = m;
  const region = process.env.SUPABASE_REGION || "ap-southeast-1";
  return `postgresql://postgres.${ref}:${password}@aws-0-${region}.pooler.supabase.com:6543/postgres?pgbouncer=true`;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const url = runtimeDbUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(url ? { datasourceUrl: url } : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
