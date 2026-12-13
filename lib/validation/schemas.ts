// ============================================================================
// DevTrack — Zod Validation Schemas
// Centralized input validation for all API mutation endpoints.
// ============================================================================

import { z } from "zod"

// ---------------------------------------------------------------------------
// Task Schemas
// ---------------------------------------------------------------------------

const priorityEnum = z.enum(["HIGH", "MEDIUM", "LOW"])

export const CreateTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Task title cannot be empty")
    .max(500, "Task title is too long")
    .transform((s) => s.trim()),
  priority: priorityEnum.default("MEDIUM"),
  dueDate: z.string().datetime().optional().nullable(),
})

export const UpdateTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Task title cannot be empty")
    .max(500, "Task title is too long")
    .transform((s) => s.trim())
    .optional(),
  completed: z.boolean().optional(),
  priority: priorityEnum.optional(),
  dueDate: z.string().datetime().optional().nullable(),
})

// ---------------------------------------------------------------------------
// Project Schemas
// ---------------------------------------------------------------------------

const projectStatusEnum = z.enum(["PLANNED", "ONGOING", "COMPLETED"])

export const CreateProjectSchema = z.object({
  title: z
    .string()
    .min(1, "Project title is required")
    .max(200, "Project title is too long")
    .transform((s) => s.trim()),
  description: z.string().max(5000).optional().nullable(),
  status: projectStatusEnum.default("PLANNED"),
  techStack: z
    .union([
      z.array(z.string().max(50)),
      z.string().transform((s) => s.split(",").map((t) => t.trim()).filter(Boolean)),
    ])
    .default([]),
  repoUrl: z.string().url("Invalid repository URL").optional().nullable().or(z.literal("")),
  liveUrl: z.string().url("Invalid live URL").optional().nullable().or(z.literal("")),
})

/**
 * Strict whitelist of updatable project fields.
 * Blocks userId, id, createdAt from being overwritten.
 */
export const UpdateProjectSchema = z.object({
  title: z
    .string()
    .min(1, "Project title is required")
    .max(200, "Project title is too long")
    .transform((s) => s.trim())
    .optional(),
  description: z.string().max(5000).optional().nullable(),
  status: projectStatusEnum.optional(),
  techStack: z
    .union([
      z.array(z.string().max(50)),
      z.string().transform((s) => s.split(",").map((t) => t.trim()).filter(Boolean)),
    ])
    .optional(),
  repoUrl: z.string().url("Invalid repository URL").optional().nullable().or(z.literal("")),
  liveUrl: z.string().url("Invalid live URL").optional().nullable().or(z.literal("")),
  notes: z.string().max(10000).optional().nullable(),
  roadmap: z.any().optional().nullable(),
  deadline: z.string().datetime().optional().nullable(),
  progress: z.number().int().min(0).max(100).optional(),
})

// ---------------------------------------------------------------------------
// Contest / Hackathon Intent Schemas
// ---------------------------------------------------------------------------

const intentEnum = z.enum(["REGISTERED", "INTERESTED", "NOT_REGISTERED"])

export const ContestIntentSchema = z.object({
  intent: intentEnum,
})

export const HackathonIntentSchema = z.object({
  intent: intentEnum,
})

// ---------------------------------------------------------------------------
// Settings Schema
// ---------------------------------------------------------------------------

export const UpdateSettingsSchema = z.object({
  cfHandle: z.string().max(50).optional().nullable().transform((v) => v?.trim() || null),
  lcUsername: z.string().max(50).optional().nullable().transform((v) => v?.trim() || null),
  ccHandle: z.string().max(50).optional().nullable().transform((v) => v?.trim() || null),
  unstopProfile: z.string().url().optional().nullable().or(z.literal("")),
  githubUsername: z.string().max(50).optional().nullable().transform((v) => v?.trim() || null),
  remindersOn: z.boolean().optional(),
  reminderMins: z.number().int().min(5).max(1440).optional(),
})

// ---------------------------------------------------------------------------
// AI Plan Project Schema
// ---------------------------------------------------------------------------

export const PlanProjectSchema = z.object({
  prompt: z
    .string()
    .min(1, "Project idea cannot be empty")
    .max(1000, "Project idea is too long")
    .transform((s) => s.trim()),
})

// ---------------------------------------------------------------------------
// Coding Stats Schema (for POST with handle updates)
// ---------------------------------------------------------------------------

export const UpdateCodingHandlesSchema = z.object({
  lcUsername: z.string().max(50).optional().nullable(),
  cfHandle: z.string().max(50).optional().nullable(),
  ccHandle: z.string().max(50).optional().nullable(),
})

// ---------------------------------------------------------------------------
// Validation Helper
// ---------------------------------------------------------------------------

import { ValidationError } from "@/lib/errors/errors"

/**
 * Validates request body against a Zod schema.
 * Returns the parsed, typed data or throws a ValidationError with field details.
 */
export function validateRequest<T>(
  body: unknown,
  schema: z.ZodSchema<T>
): T {
  const result = schema.safeParse(body)

  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of result.error.issues) {
      const path = issue.path.join(".") || "_root"
      if (!fieldErrors[path]) fieldErrors[path] = []
      fieldErrors[path].push(issue.message)
    }

    const firstError = result.error.issues[0]?.message || "Invalid input"
    throw new ValidationError(firstError, fieldErrors)
  }

  return result.data
}
