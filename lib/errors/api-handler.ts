// ============================================================================
// DevTrack — API Route Error Handler (Higher-Order Function)
// Wraps every API route handler to provide uniform error handling,
// structured responses, and request timing.
// ============================================================================

import { NextResponse } from "next/server"
import { logger, generateRequestId } from "@/lib/logger"
import { AppError, isOperationalError, ValidationError } from "./errors"

type RouteHandler = (
  request: Request,
  context?: { params: Promise<Record<string, string>> }
) => Promise<NextResponse>

interface ErrorResponseBody {
  success: false
  error: {
    code: string
    message: string
    fields?: Record<string, string[]>
  }
}

/**
 * Wraps an API route handler with:
 * 1. Uniform error catching and structured JSON responses
 * 2. Request timing via X-Response-Time header
 * 3. Request ID generation for log tracing
 * 4. Safe error messages (no internal details leaked to clients)
 */
export function withErrorHandler(handler: RouteHandler): RouteHandler {
  return async (request: Request, context?: { params: Promise<Record<string, string>> }) => {
    const requestId = generateRequestId()
    const startTime = performance.now()
    const route = new URL(request.url).pathname

    try {
      const response = await handler(request, context)

      // Attach timing and tracing headers
      const duration = Math.round(performance.now() - startTime)
      response.headers.set("X-Response-Time", `${duration}ms`)
      response.headers.set("X-Request-Id", requestId)

      logger.debug("Request completed", { requestId, route, duration })

      return response
    } catch (error: unknown) {
      const duration = Math.round(performance.now() - startTime)

      if (isOperationalError(error)) {
        // Expected/operational error — log at warn level, return clean response
        logger.warn("Operational error", { requestId, route, duration }, error)

        const body: ErrorResponseBody = {
          success: false,
          error: {
            code: error.code,
            message: error.message,
          },
        }

        // Include field-level validation errors if available
        if (error instanceof ValidationError && error.fields) {
          body.error.fields = error.fields
        }

        const response = NextResponse.json(body, { status: error.statusCode })
        response.headers.set("X-Response-Time", `${duration}ms`)
        response.headers.set("X-Request-Id", requestId)
        return response
      }

      // Unexpected/programming error — log full details, return generic 500
      const err = error instanceof Error ? error : new Error(String(error))
      logger.error("Unhandled error", { requestId, route, duration }, err)

      const response = NextResponse.json(
        {
          success: false,
          error: {
            code: "INTERNAL_ERROR",
            message: "An unexpected error occurred. Please try again later.",
          },
        },
        { status: 500 }
      )
      response.headers.set("X-Response-Time", `${duration}ms`)
      response.headers.set("X-Request-Id", requestId)
      return response
    }
  }
}

/**
 * Helper to require authentication in a route handler.
 * Throws AuthError if session is missing.
 */
export { AppError, ValidationError } from "./errors"
export { AuthError, NotFoundError, ForbiddenError } from "./errors"
