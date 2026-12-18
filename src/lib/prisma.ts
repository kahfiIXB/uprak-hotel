import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

function getDatasourceUrl() {
  const configuredUrl = process.env.DATABASE_URL;
  if (!configuredUrl) throw new Error("DATABASE_URL wajib dikonfigurasi untuk Prisma");

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch {
    throw new Error("DATABASE_URL bukan URL koneksi MySQL yang valid");
  }

  const defaultConnectionLimit = process.env.NODE_ENV === "production" ? 1 : 5;
  const connectionLimitValue = process.env.PRISMA_CONNECTION_LIMIT
    ?? url.searchParams.get("connection_limit")
    ?? String(defaultConnectionLimit);
  const connectionLimit = Number(connectionLimitValue);
  if (!Number.isInteger(connectionLimit) || connectionLimit < 1 || connectionLimit > 100) {
    throw new Error("PRISMA_CONNECTION_LIMIT harus berupa bilangan bulat antara 1 dan 100");
  }

  const poolTimeoutValue = process.env.PRISMA_POOL_TIMEOUT_SECONDS
    ?? url.searchParams.get("pool_timeout")
    ?? "20";
  const poolTimeout = Number(poolTimeoutValue);
  if (!Number.isInteger(poolTimeout) || poolTimeout < 1 || poolTimeout > 300) {
    throw new Error("PRISMA_POOL_TIMEOUT_SECONDS harus berupa bilangan bulat antara 1 dan 300");
  }

  url.searchParams.set("connection_limit", String(connectionLimit));
  url.searchParams.set("pool_timeout", String(poolTimeout));
  return url.toString();
}

export const prisma =
  globalThis.prisma ??
  new PrismaClient({
    datasources: { db: { url: getDatasourceUrl() } },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.prisma = prisma;
}
