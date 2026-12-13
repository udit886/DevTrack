// ============================================================================
// DevTrack — Structured JSON Logger
// Replaces scattered console.log/error calls with structured, leveled logging.
// ============================================================================

type LogLevel = "debug" | "info" | "warn" | "error"

interface LogContext {
  requestId?: string
  userId?: string
  route?: string
  duration?: number
  [key: string]: unknown
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

const isProduction = process.env.NODE_ENV === "production"
const minLevel: LogLevel = isProduction ? "info" : "debug"

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[minLevel]
}

function formatMessage(
  level: LogLevel,
  message: string,
  context?: LogContext,
  error?: Error
) {
  const timestamp = new Date().toISOString()

  if (isProduction) {
    // Structured JSON for production log aggregation (Vercel, Datadog, etc.)
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...context,
      ...(error && {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
      }),
    })
  }

  // Human-readable format for development
  const levelIcons: Record<LogLevel, string> = {
    debug: "🔍",
    info: "ℹ️",
    warn: "⚠️",
    error: "❌",
  }

  const contextStr = context
    ? ` ${Object.entries(context)
        .map(([k, v]) => `${k}=${v}`)
        .join(" ")}`
    : ""

  return `${levelIcons[level]} [${timestamp}] [${level.toUpperCase()}] ${message}${contextStr}${
    error ? `\n  Error: ${error.message}\n  Stack: ${error.stack}` : ""
  }`
}

export const logger = {
  debug(message: string, context?: LogContext) {
    if (!shouldLog("debug")) return
    console.debug(formatMessage("debug", message, context))
  },

  info(message: string, context?: LogContext) {
    if (!shouldLog("info")) return
    console.info(formatMessage("info", message, context))
  },

  warn(message: string, context?: LogContext, error?: Error) {
    if (!shouldLog("warn")) return
    console.warn(formatMessage("warn", message, context, error))
  },

  error(message: string, context?: LogContext, error?: Error) {
    if (!shouldLog("error")) return
    console.error(formatMessage("error", message, context, error))
  },
}

/**
 * Generate a short unique request ID for tracing.
 */
export function generateRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`
}
