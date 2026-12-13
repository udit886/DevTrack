import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { withErrorHandler } from "@/lib/errors/api-handler"
import { AuthError } from "@/lib/errors/errors"
import { CreateTaskSchema, validateRequest } from "@/lib/validation/schemas"
import { logger } from "@/lib/logger"

export const GET = withErrorHandler(async () => {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    // If unauthenticated, return sample default tasks
    return NextResponse.json({
      success: true,
      tasks: [
        { id: "sample-1", title: "⚡ Connect Codeforces API cron worker", priority: "HIGH", completed: true },
        { id: "sample-2", title: "🔐 Set up Resend API key for contest reminders", priority: "MEDIUM", completed: false },
        { id: "sample-3", title: "🏆 Participate in LeetCode Biweekly Contest", priority: "HIGH", completed: false },
      ],
    })
  }

  const tasks = await prisma.task.findMany({
    where: { userId: session.user.id },
    orderBy: [{ completed: "asc" }, { createdAt: "desc" }],
  })

  return NextResponse.json({ success: true, tasks })
})

export const POST = withErrorHandler(async (request: Request) => {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    throw new AuthError("Must be logged in to save tasks")
  }

  const body = await request.json()
  const { title, priority } = validateRequest(body, CreateTaskSchema)

  const newTask = await prisma.task.create({
    data: {
      userId: session.user.id,
      title,
      priority,
    },
  })

  logger.info("Task created", { userId: session.user.id, taskId: newTask.id })
  return NextResponse.json({ success: true, task: newTask })
})
