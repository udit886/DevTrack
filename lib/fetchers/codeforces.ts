import { prisma } from "@/lib/prisma"
import { fetchWithTimeout } from "@/lib/cache"
import { logger } from "@/lib/logger"

export interface CFContest {
  id: number
  name: string
  type: string
  phase: string
  frozen: boolean
  durationSeconds: number
  startTimeSeconds?: number
  relativeTimeSeconds?: number
}

/**
 * Fetches upcoming and live coding contests from Codeforces official public API
 * and syncs them into our Neon PostgreSQL database.
 */
export async function syncCodeforcesContests() {
  try {
    logger.info("Fetching Codeforces contests from public API...")

    const res = await fetchWithTimeout(
      "https://codeforces.com/api/contest.list",
      {
        headers: { "User-Agent": "DevTrack-SDE-Dashboard/1.0" },
        cache: "no-store",
      },
      { timeoutMs: 10000, retries: 1 }
    )

    if (!res.ok) {
      throw new Error(`Codeforces API responded with status ${res.status}`)
    }

    const data = await res.json()
    if (data.status !== "OK" || !Array.isArray(data.result)) {
      throw new Error("Invalid format received from Codeforces API")
    }

    // Filter for upcoming contests (phase === "BEFORE") and live (phase === "CODING")
    const upcoming = data.result.filter(
      (c: CFContest) => (c.phase === "BEFORE" || c.phase === "CODING") && c.startTimeSeconds
    )

    logger.info(`Found ${upcoming.length} upcoming/live Codeforces contests. Syncing to DB...`)

    let syncedCount = 0
    for (const contest of upcoming) {
      if (!contest.startTimeSeconds) continue
      
      const externalId = `CF-${contest.id}`
      const startTime = new Date(contest.startTimeSeconds * 1000)
      const url = `https://codeforces.com/contests/${contest.id}`

      await prisma.contest.upsert({
        where: { externalId },
        update: {
          title: contest.name,
          startTime,
          durationSec: contest.durationSeconds || 7200,
          url,
          platform: "CODEFORCES",
        },
        create: {
          externalId,
          platform: "CODEFORCES",
          title: contest.name,
          startTime,
          durationSec: contest.durationSeconds || 7200,
          url,
        },
      })
      syncedCount++
    }

    return { success: true, platform: "CODEFORCES", count: syncedCount }
  } catch (error: any) {
    logger.error("Error syncing Codeforces contests", { platform: "CODEFORCES" }, error)
    return { success: false, platform: "CODEFORCES", error: error.message }
  }
}
