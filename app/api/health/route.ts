// ============================================================================
// DevTrack — Health Check Endpoint
// GET /api/health — Returns system health status for uptime monitoring.
// ============================================================================

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { HealthCheckResponse } from "@/types/api"

const APP_VERSION = process.env.npm_package_version || "0.1.0"
const startTime = Date.now()

export async function GET() {
  const checks: HealthCheckResponse["checks"] = {
    database: { status: "ok", latencyMs: 0 },
    memory: { usedMB: 0, totalMB: 0, percentUsed: 0 },
  }

  let overallStatus: HealthCheckResponse["status"] = "healthy"

  // 1. Database Connectivity Check
  try {
    const dbStart = performance.now()
    await prisma.$queryRaw`SELECT 1`
    checks.database.latencyMs = Math.round(performance.now() - dbStart)
  } catch (error: unknown) {
    checks.database.status = "error"
    checks.database.error =
      error instanceof Error ? error.message : "Unknown database error"
    overallStatus = "unhealthy"
  }

  // 2. Memory Usage Check
  if (typeof process !== "undefined" && process.memoryUsage) {
    const mem = process.memoryUsage()
    const usedMB = Math.round(mem.heapUsed / 1024 / 1024)
    const totalMB = Math.round(mem.heapTotal / 1024 / 1024)
    checks.memory = {
      usedMB,
      totalMB,
      percentUsed: Math.round((usedMB / totalMB) * 100),
    }

    // Flag as degraded if memory usage is above 90%
    if (checks.memory.percentUsed > 90) {
      overallStatus = overallStatus === "unhealthy" ? "unhealthy" : "degraded"
    }
  }

  // 3. Database latency warning (> 2s is degraded)
  if (
    checks.database.status === "ok" &&
    checks.database.latencyMs > 2000
  ) {
    overallStatus = overallStatus === "unhealthy" ? "unhealthy" : "degraded"
  }

  const response: HealthCheckResponse = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    checks,
    version: APP_VERSION,
    uptime: Math.round((Date.now() - startTime) / 1000),
  }

  const httpStatus = overallStatus === "unhealthy" ? 503 : 200

  return NextResponse.json(response, { status: httpStatus })
}
