import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    }
  }
)

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (NextAuth API routes)
     * - api/v1 (External API routes)
     * - api/upload (Asset upload routes)
     * - api/company (Company logo and settings public API)
     * - api/verify (Public document verification API)
     * - verify (Public document verification portal)
     * - images (Public company images & letterhead assets)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - login (login page)
     */
    "/((?!api/auth|api/v1|api/upload|api/company|api/verify|verify|images|_next/static|_next/image|favicon.ico|login).*)",
  ],
}
