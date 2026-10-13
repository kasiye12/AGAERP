import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { canUserAccessRoute } from "@/lib/rbac";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // If logged in, enforce module-level RBAC route clearance
    if (token) {
      const check = canUserAccessRoute(
        {
          id: token.id as string,
          username: token.username as string,
          role: token.role as string,
          roleCode: token.roleCode as string,
          modules: (token.modules as string[]) || [],
          permissions: (token.permissions as string[]) || [],
        },
        pathname
      );

      if (!check.allowed) {
        const url = req.nextUrl.clone();
        url.pathname = "/unauthorized";
        url.searchParams.set("from", pathname);
        if (check.requiredModule) {
          url.searchParams.set("module", check.requiredModule);
        }
        return NextResponse.rewrite(url);
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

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
     * - unauthorized (access restricted page)
     * - api/reports (Report download endpoints)
     * - reports/*.pdf (Static report downloads)
     */
    "/((?!api/auth|api/v1|api/upload|api/company|api/verify|api/reports|reports/.*\\.pdf|verify|images|_next/static|_next/image|favicon.ico|login|unauthorized).*)",
  ],
};
