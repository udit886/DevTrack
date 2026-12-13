import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { withErrorHandler } from "@/lib/errors/api-handler"
import { AuthError } from "@/lib/errors/errors"
import { CreateProjectSchema, validateRequest } from "@/lib/validation/schemas"
import { logger } from "@/lib/logger"

export const GET = withErrorHandler(async () => {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    // Sample portfolio projects when unauthenticated
    return NextResponse.json({
      success: true,
      projects: [
        {
          id: "proj-1",
          title: "AI Travel Planner",
          description: "Full-stack intelligent itinerary generation engine built with Next.js App Router, Gemini AI, and Neon PostgreSQL.",
          status: "COMPLETED",
          techStack: ["Next.js 16", "TypeScript", "Tailwind CSS", "Neon DB", "Gemini API"],
          repoUrl: null,
          liveUrl: null,
        },
        {
          id: "proj-2",
          title: "DevTrack Developer Dashboard",
          description: "Autonomous competitive programming and hackathon tracker with automated cron syncs from Codeforces, LeetCode, and Unstop.",
          status: "ONGOING",
          techStack: ["Next.js", "Prisma ORM", "PostgreSQL", "NextAuth", "Turbopack"],
          repoUrl: "https://github.com/udit886/DevTrack",
          liveUrl: null,
        },
        {
          id: "proj-3",
          title: "Video AI Summarizer",
          description: "High-performance AI video transcription and chapter summary generator deployed on Vercel Edge functions.",
          status: "COMPLETED",
          techStack: ["React", "Python", "Whisper AI", "Vercel SDK"],
          repoUrl: null,
          liveUrl: null,
        },
      ],
    })
  }

  const projects = await prisma.project.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ success: true, projects })
})

export const POST = withErrorHandler(async (request: Request) => {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    throw new AuthError("Must be logged in to create projects")
  }

  const body = await request.json()
  const validated = validateRequest(body, CreateProjectSchema)

  const newProject = await prisma.project.create({
    data: {
      userId: session.user.id,
      ...validated,
    },
  })

  logger.info("Project created", { userId: session.user.id, projectId: newProject.id })
  return NextResponse.json({ success: true, project: newProject })
})
