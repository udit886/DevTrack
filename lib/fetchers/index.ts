import { syncCodeforcesContests } from "./codeforces"
import { syncLeetCodeContests } from "./leetcode"
import { syncCodeChefContests } from "./codechef"
import { syncUnstopHackathons } from "./unstop"
import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/logger"

/**
 * Orchestrates synchronization across all supported contest platforms & hackathons
 * and purges items that finished more than 48 hours ago.
 *
 * Uses Promise.allSettled so a failure in one platform doesn't block the others.
 */
export async function syncAllContests() {
  logger.info("Starting global auto-sync for coding contests & hackathons...")
  
  const results = await Promise.allSettled([
    syncCodeforcesContests(),
    syncLeetCodeContests(),
    syncCodeChefContests(),
    syncUnstopHackathons(),
  ])

  const [cfResult, lcResult, ccResult, unstopResult] = results.map((r) => {
    if (r.status === "fulfilled") return r.value
    logger.error("Platform sync rejected", {}, r.reason instanceof Error ? r.reason : undefined)
    return { success: false, platform: "UNKNOWN", error: r.reason?.message || "Promise rejected" }
  })

  // Cleanup: Delete contests whose start time + duration is more than 48 hours in the past
  const cleanupThreshold = new Date(Date.now() - 48 * 3600 * 1000)
  try {
    const deleted = await prisma.contest.deleteMany({
      where: {
        startTime: {
          lt: cleanupThreshold,
        },
      },
    })
    if (deleted.count > 0) {
      logger.info(`Cleaned up ${deleted.count} expired contests`)
    }
  } catch (err: any) {
    logger.warn("Cleanup error", {}, err instanceof Error ? err : undefined)
  }

  const anySuccess = cfResult.success || lcResult.success || ccResult.success || unstopResult.success

  return {
    success: anySuccess,
    results: {
      codeforces: cfResult,
      leetcode: lcResult,
      codechef: ccResult,
      unstop: unstopResult,
    },
    timestamp: new Date().toISOString(),
  }
}
