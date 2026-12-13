import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { withErrorHandler } from "@/lib/errors/api-handler"
import { AuthError, NotFoundError } from "@/lib/errors/errors"
import { UpdateTaskSchema, validateRequest } from "@/lib/validation/schemas"
import { logger } from "@/lib/logger"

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
    const validated = validateRequest(body, UpdateTaskSchema)

    try {
      const updated = await prisma.task.update({
        where: { id, userId: session.user.id },
        data: validated,
      })

      return NextResponse.json({ success: true, task: updated })
    } catch {
      throw new NotFoundError("Task")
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
      await prisma.task.delete({
        where: { id, userId: session.user.id },
      })
    } catch {
      throw new NotFoundError("Task")
    }

    logger.info("Task deleted", { userId: session.user.id, taskId: id })
    return NextResponse.json({ success: true })
  }
)
