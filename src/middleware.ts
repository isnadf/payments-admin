import { auth } from "~/server/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;

  // Define protected routes - ALL routes except auth and public assets
  const isProtectedRoute = !nextUrl.pathname.startsWith('/auth') && 
                           !nextUrl.pathname.startsWith('/api/auth') &&
                           !nextUrl.pathname.startsWith('/_next') &&
                           !nextUrl.pathname.startsWith('/favicon.ico');

  // Force authentication for all protected routes
  if (isProtectedRoute && !isLoggedIn) {
    return NextResponse.redirect(new URL('/auth/signin', nextUrl));
  }

  // If logged in and trying to access sign-in page, redirect to dashboard
  if (isLoggedIn && nextUrl.pathname === '/auth/signin') {
    return NextResponse.redirect(new URL('/payment-dashboard', nextUrl));
  }

  // If logged in and accessing root, redirect to dashboard
  if (isLoggedIn && nextUrl.pathname === '/') {
    return NextResponse.redirect(new URL('/payment-dashboard', nextUrl));
  }

  return NextResponse.next();
});

// Configure which routes this middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
