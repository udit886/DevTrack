import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ContestIntent } from "@prisma/client"
import { withErrorHandler } from "@/lib/errors/api-handler"
import { AuthError } from "@/lib/errors/errors"
import { ContestIntentSchema, validateRequest } from "@/lib/validation/schemas"

export const POST = withErrorHandler(
  async (
    request: Request,
    context?: { params: Promise<Record<string, string>> }
  ) => {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      throw new AuthError("Authentication required to update contest status")
    }

    const resolvedParams = await context!.params
    const contestId = resolvedParams.id
    const body = await request.json()
    const { intent } = validateRequest(body, ContestIntentSchema)

    const updated = await prisma.userContestStatus.upsert({
      where: {
        userId_contestId: {
          userId: session.user.id,
          contestId,
        },
      },
      update: {
        intent: intent as ContestIntent,
      },
      create: {
        userId: session.user.id,
        contestId,
        intent: intent as ContestIntent,
      },
    })

    return NextResponse.json({
      success: true,
      status: updated,
      message: `Contest marked as ${intent}`,
    })
  }
)
