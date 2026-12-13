// ============================================================================
// DevTrack — Custom Error Classes
// Typed, HTTP-aware error hierarchy for consistent API error handling.
// ============================================================================

export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: string
  public readonly isOperational: boolean

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = "INTERNAL_ERROR",
    isOperational: boolean = true
  ) {
    super(message)
    this.name = this.constructor.name
    this.statusCode = statusCode
    this.code = code
    this.isOperational = isOperational
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

export class ValidationError extends AppError {
  public readonly fields?: Record<string, string[]>

  constructor(message: string, fields?: Record<string, string[]>) {
    super(message, 400, "VALIDATION_ERROR")
    this.fields = fields
  }
}

export class AuthError extends AppError {
  constructor(message: string = "Authentication required") {
    super(message, 401, "AUTH_ERROR")
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = "Access denied") {
    super(message, 403, "FORBIDDEN")
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = "Resource") {
    super(`${resource} not found`, 404, "NOT_FOUND")
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = "Too many requests. Please try again later.") {
    super(message, 429, "RATE_LIMIT_EXCEEDED")
  }
}

export class ExternalServiceError extends AppError {
  public readonly service: string

  constructor(service: string, message?: string) {
    super(
      message || `External service "${service}" is unavailable`,
      502,
      "EXTERNAL_SERVICE_ERROR"
    )
    this.service = service
  }
}

/**
 * Type guard to distinguish operational (expected) errors from programming bugs.
 * Operational errors get clean client responses; bugs get generic 500s.
 */
export function isOperationalError(error: unknown): error is AppError {
  return error instanceof AppError && error.isOperational
}
