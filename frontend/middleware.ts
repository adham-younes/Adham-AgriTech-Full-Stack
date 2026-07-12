import { NextResponse, type NextRequest } from "next/server"

import { updateSession } from "./lib/supabase/middleware"

export async function middleware(request: NextRequest) {
  if (
    process.env.NODE_ENV === "production" &&
    /^\/api\/(?:test(?:-|\/)|debug\/|migrations\/|platform-test(?:\/|$))/.test(request.nextUrl.pathname)
  ) {
    return new NextResponse(null, { status: 404 })
  }

  return updateSession(request)
}

export const config = {
  matcher: [
    "/api/test/:path*",
    "/api/test-:path*",
    "/api/debug/:path*",
    "/api/migrations/:path*",
    "/api/platform-test",
    "/((?!api/|_next/static|_next/image|favicon.ico|tile.png).*)",
  ],
}
