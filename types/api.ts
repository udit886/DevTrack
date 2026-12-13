// ============================================================================
// DevTrack — Shared API Response Types
// Consistent TypeScript interfaces for all API responses.
// ============================================================================

/**
 * Standard success response wrapper.
 */
export interface ApiResponse<T = unknown> {
  success: true
  data?: T
  message?: string
}

/**
 * Standard error response.
 */
export interface ApiErrorResponse {
  success: false
  error: {
    code: string
    message: string
    fields?: Record<string, string[]>
  }
}

/**
 * Paginated list response.
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// ---------------------------------------------------------------------------
// Domain-Specific Response Types
// ---------------------------------------------------------------------------

export interface ContestResponse {
  id: string
  externalId: string
  platform: string
  title: string
  startTime: string
  durationSec: number
  url: string
  intent: string
}

export interface HackathonResponse {
  id: string
  externalId: string
  platform: string
  title: string
  organizer: string | null
  deadline: string
  startDate: string | null
  endDate: string | null
  url: string
  prizePool: string | null
  teamSize: string | null
  isOnline: boolean
  intent: string
}

export interface TaskResponse {
  id: string
  title: string
  completed: boolean
  priority: string
  dueDate: string | null
  createdAt: string
  updatedAt: string
}

export interface ProjectResponse {
  id: string
  title: string
  description: string | null
  status: string
  techStack: string[]
  repoUrl: string | null
  liveUrl: string | null
  notes: string | null
  roadmap: unknown
  deadline: string | null
  progress: number
  createdAt: string
  updatedAt: string
}

export interface UserSettings {
  cfHandle: string | null
  lcUsername: string | null
  ccHandle: string | null
  unstopProfile: string | null
  githubUsername: string | null
  remindersOn: boolean
  reminderMins: number
}

export interface HealthCheckResponse {
  status: "healthy" | "degraded" | "unhealthy"
  timestamp: string
  checks: {
    database: { status: "ok" | "error"; latencyMs: number; error?: string }
    memory: { usedMB: number; totalMB: number; percentUsed: number }
  }
  version: string
  uptime: number
}
