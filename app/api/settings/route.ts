// ============================================================================
// DevTrack — Settings API
// GET  /api/settings — Returns current user preferences
// PATCH /api/settings — Updates user preferences in PostgreSQL
// ============================================================================

import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { withErrorHandler } from "@/lib/errors/api-handler"
import { AuthError } from "@/lib/errors/errors"
import { UpdateSettingsSchema, validateRequest } from "@/lib/validation/schemas"
import { logger } from "@/lib/logger"

export const GET = withErrorHandler(async () => {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    throw new AuthError()
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      cfHandle: true,
      lcUsername: true,
      ccHandle: true,
      unstopProfile: true,
      githubUsername: true,
      remindersOn: true,
      reminderMins: true,
    },
  })

  if (!user) {
    throw new AuthError("User not found")
  }

  return NextResponse.json({
    success: true,
    settings: user,
  })
})

export const PATCH = withErrorHandler(async (request: Request) => {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    throw new AuthError()
  }

  const body = await request.json()
  const validated = validateRequest(body, UpdateSettingsSchema)

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: validated,
    select: {
      cfHandle: true,
      lcUsername: true,
      ccHandle: true,
      unstopProfile: true,
      githubUsername: true,
      remindersOn: true,
      reminderMins: true,
    },
  })

  logger.info("User settings updated", { userId: session.user.id })

  return NextResponse.json({
    success: true,
    settings: updated,
    message: "Preferences saved successfully",
  })
})
