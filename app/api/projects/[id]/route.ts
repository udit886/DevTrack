import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { withErrorHandler } from "@/lib/errors/api-handler"
import { AuthError, NotFoundError } from "@/lib/errors/errors"
import { UpdateProjectSchema, validateRequest } from "@/lib/validation/schemas"
import { logger } from "@/lib/logger"

/**
 * PATCH — Update a project with strict field whitelisting.
 * Previously accepted raw `data: body` which allowed overwriting userId, createdAt, etc.
 * Now validates through UpdateProjectSchema which only permits safe fields.
 */
export const PATCH = withErrorHandler(
  async (
    request: Request,
    context?: { params: Promise<Record<string, string>> }
  ) => {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      throw new AuthError()
    }

    const resolvedParams = await context!.params
    const id = resolvedParams.id
    const body = await request.json()

    // Strict field whitelisting — blocks userId, id, createdAt from being overwritten
    const validated = validateRequest(body, UpdateProjectSchema)

    // Handle Prisma Json? nullable field — Prisma requires Prisma.JsonNull, not plain null
    const prismaData: Record<string, unknown> = { ...validated }
    if (validated.roadmap === null) {
      prismaData.roadmap = Prisma.JsonNull
    }
    // Remove undefined keys so Prisma doesn't try to set them
    for (const key of Object.keys(prismaData)) {
      if (prismaData[key] === undefined) delete prismaData[key]
    }

    try {
      const updated = await prisma.project.update({
        where: { id, userId: session.user.id },
        data: prismaData,
      })

      return NextResponse.json({ success: true, project: updated })
    } catch {
      throw new NotFoundError("Project")
    }
  }
)

export const DELETE = withErrorHandler(
  async (
    request: Request,
    context?: { params: Promise<Record<string, string>> }
  ) => {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      throw new AuthError()
    }

    const resolvedParams = await context!.params
    const id = resolvedParams.id

    try {
      await prisma.project.delete({
        where: { id, userId: session.user.id },
      })
    } catch {
      throw new NotFoundError("Project")
    }

    logger.info("Project deleted", { userId: session.user.id, projectId: id })
    return NextResponse.json({ success: true })
  }
)
