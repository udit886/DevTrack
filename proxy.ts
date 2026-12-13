// ============================================================================
// DevTrack — Next.js Edge Middleware
// Route protection, security headers, and CORS configuration.
// ============================================================================

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"

// Routes that require authentication
const PROTECTED_ROUTES = [
  "/settings",
  "/todo",
  "/projects",
  "/contests",
  "/hackathons",
  "/calendar",
]

// API routes that require authentication (mutations only)
const PROTECTED_API_ROUTES = [
  "/api/todos",
  "/api/projects",
  "/api/settings",
]

// Security headers applied to all responses
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-XSS-Protection": "1; mode=block",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}

// Add HSTS only in production
const PRODUCTION_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // -----------------------------------------------------------------------
  // 1. Security Headers (applied to ALL responses)
  // -----------------------------------------------------------------------
  const response = NextResponse.next()

  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value)
  }

  if (process.env.NODE_ENV === "production") {
    for (const [key, value] of Object.entries(PRODUCTION_HEADERS)) {
      response.headers.set(key, value)
    }
  }

  // -----------------------------------------------------------------------
  // 2. Route Protection — Dashboard Pages
  // -----------------------------------------------------------------------
  const isProtectedPage = PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route)
  )

  if (isProtectedPage) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    })

    if (!token) {
      const loginUrl = new URL("/login", request.url)
      loginUrl.searchParams.set("callbackUrl", pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  // -----------------------------------------------------------------------
  // 3. API Route Protection — Mutation Methods Only
  // -----------------------------------------------------------------------
  const isProtectedApi = PROTECTED_API_ROUTES.some((route) =>
    pathname.startsWith(route)
  )
  const isMutationMethod = ["POST", "PATCH", "PUT", "DELETE"].includes(
    request.method
  )

  if (isProtectedApi && isMutationMethod) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    })

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "AUTH_ERROR",
            message: "Authentication required",
          },
        },
        { status: 401 }
      )
    }
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    "/((?!_next/static|_next/image|favicon.ico|public/).*)",
  ],
}
