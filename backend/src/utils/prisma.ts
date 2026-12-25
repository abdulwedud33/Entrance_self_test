import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

/** A dashboard asks up to ten things at once. By default a small server would let them wait for each other. */
const withConnections = (url?: string) =>
  url && !url.includes("connection_limit") ? `${url}${url.includes("?") ? "&" : "?"}connection_limit=10` : url;

export const prisma = globalForPrisma.prisma || new PrismaClient({
  datasourceUrl: withConnections(process.env.DATABASE_URL),
  log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
});

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
