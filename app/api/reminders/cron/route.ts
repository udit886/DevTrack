import { NextResponse } from "next/server"
import { evaluateAndSendReminders } from "@/lib/reminders/evaluator"
import { withErrorHandler } from "@/lib/errors/api-handler"

export const GET = withErrorHandler(async () => {
  const result = await evaluateAndSendReminders()
  return NextResponse.json(result)
})

export const POST = withErrorHandler(async () => {
  const result = await evaluateAndSendReminders()
  return NextResponse.json(result)
})
