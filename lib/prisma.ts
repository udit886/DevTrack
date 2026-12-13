import { PrismaClient } from "@prisma/client"
import { logger } from "@/lib/logger"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? [
            { emit: "event", level: "query" },
            { emit: "stdout", level: "warn" },
            { emit: "stdout", level: "error" },
          ]
        : [
            { emit: "stdout", level: "warn" },
            { emit: "stdout", level: "error" },
          ],
  })

// Development query logging
if (process.env.NODE_ENV === "development") {
  ;(prisma as any).$on?.("query", (e: any) => {
    if (e.duration > 500) {
      logger.warn("Slow Prisma query detected", {
        duration: e.duration,
        query: e.query?.substring(0, 200),
      })
    }
  })
}

// Graceful shutdown — close database connections on process exit
if (typeof process !== "undefined") {
  const shutdown = async () => {
    logger.info("Shutting down Prisma client...")
    await prisma.$disconnect()
  }

  process.on("beforeExit", shutdown)
  process.on("SIGINT", async () => {
    await shutdown()
    process.exit(0)
  })
  process.on("SIGTERM", async () => {
    await shutdown()
    process.exit(0)
  })
}

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}
