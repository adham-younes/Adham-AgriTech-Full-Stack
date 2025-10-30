import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

const PUBLIC_PATH_PREFIXES = ["/marketplace", "/partners", "/docs"]

function isAuthPath(pathname: string) {
  return pathname === "/auth" || pathname.startsWith("/auth/")
}

function isPublicPath(pathname: string) {
  if (pathname === "/") {
    return true
  }

  return PUBLIC_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isAuthRoute = isAuthPath(pathname)
  const isPublicRoute = isPublicPath(pathname)

  let supabaseResponse = NextResponse.next({
    request,
  })

  let user = null

  const hasSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name === "sb-access-token" || cookie.name.endsWith("-auth-token"))

  if (hasSessionCookie) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            supabaseResponse = NextResponse.next({
              request,
            })
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options),
            )
          },
        },
      },
    )

    const {
      data: { user: supabaseUser },
    } = await supabase.auth.getUser()

    user = supabaseUser
  }

  if (!user && !isAuthRoute && !isPublicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = "/auth/login"
    url.searchParams.set("redirectedFrom", pathname)
    return NextResponse.redirect(url)
  }

  if (user && isAuthRoute) {
    const url = request.nextUrl.clone()
    url.pathname = "/dashboard"
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
