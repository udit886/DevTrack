import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ContestIntent } from "@prisma/client"
import { withErrorHandler } from "@/lib/errors/api-handler"
import { AuthError } from "@/lib/errors/errors"
import { HackathonIntentSchema, validateRequest } from "@/lib/validation/schemas"

export const POST = withErrorHandler(
  async (
    request: Request,
    context?: { params: Promise<Record<string, string>> }
  ) => {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      throw new AuthError("Authentication required to update hackathon status")
    }

    const resolvedParams = await context!.params
    const hackathonId = resolvedParams.id
    const body = await request.json()
    const { intent } = validateRequest(body, HackathonIntentSchema)

    const updated = await prisma.userHackathonStatus.upsert({
      where: {
        userId_hackathonId: {
          userId: session.user.id,
          hackathonId,
        },
      },
      update: {
        intent: intent as ContestIntent,
      },
      create: {
        userId: session.user.id,
        hackathonId,
        intent: intent as ContestIntent,
      },
    })

    return NextResponse.json({
      success: true,
      status: updated,
      message: `Hackathon marked as ${intent}`,
    })
  }
)
