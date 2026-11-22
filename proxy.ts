import { NextRequest, NextResponse } from "next/server"
import { jwtVerify } from "jose"

const publicPaths = ["/login", "/register"]

function getSecret() {
  const secret = process.env.AUTH_SECRET
  if (!secret) throw new Error("AUTH_SECRET가 설정되지 않았습니다.")
  return new TextEncoder().encode(secret)
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get("my_exercise_session")?.value
  let authenticated = false

  if (token) {
    try {
      await jwtVerify(token, getSecret())
      authenticated = true
    } catch {
      authenticated = false
    }
  }

  if (!authenticated && !publicPaths.includes(pathname)) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("next", pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (authenticated && publicPaths.includes(pathname)) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
