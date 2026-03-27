import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request: NextRequest) {
  // CORS handling
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { status: 200 });
  }

  // Get the pathname
  const { pathname } = request.nextUrl;

  // Skip middleware for API routes, static files, and other special paths
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/manifest.json') ||
    pathname.startsWith('/sw.js') ||
    pathname.startsWith('/public/')
  ) {
    return NextResponse.next();
  }

  // Use pathname directly for auth checks
  const pathWithoutLocale = pathname;

  // Public routes that don't require authentication
  const publicRoutes = [
    '/',
    '/auth/signin',
    '/auth/signup',
    '/auth/error',
    '/auth/verify-request',
    '/api/auth',
    '/api/health',
  ];

  // Check if the route is public (using path without locale)
  const isPublicRoute = publicRoutes.some(route => 
    pathWithoutLocale.startsWith(route) || pathWithoutLocale === route
  );

  // API routes that require authentication
  const protectedApiRoutes = [
    '/api/users',
    '/api/projects',
    '/api/tasks',
    '/api/messages',
    '/api/files',
    '/api/meetings',
    '/api/notifications',
    '/api/lecturer',
  ];

  // Protected pages that require authentication
  const protectedPageRoutes = [
    '/dashboard',
    '/projects',
    '/messages',
    '/calendar',
    '/profile',
    '/settings',
  ];

  const isProtectedApiRoute = protectedApiRoutes.some(route => 
    pathWithoutLocale.startsWith(route)
  );
  
  const isProtectedPageRoute = protectedPageRoutes.some(route => 
    pathWithoutLocale.startsWith(route)
  );

  // Skip authentication for public routes
  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Check authentication for protected routes
  if (isProtectedApiRoute || isProtectedPageRoute) {
    try {
      const token = await getToken({
        req: request,
        secret: process.env.NEXTAUTH_SECRET,
      });

      if (!token) {
        if (isProtectedApiRoute) {
          return NextResponse.json(
            { error: 'Authentication required' },
            { status: 401 }
          );
        } else {
          // Redirect to signin page for protected pages
          const signInUrl = new URL('/auth/signin', request.url);
          signInUrl.searchParams.set('callbackUrl', pathname);
          return NextResponse.redirect(signInUrl);
        }
      }

      // Role-based access control for admin routes
      if (pathWithoutLocale.startsWith('/admin') && token.role !== 'ADMIN') {
        if (isProtectedApiRoute) {
          return NextResponse.json(
            { error: 'Insufficient permissions' },
            { status: 403 }
          );
        } else {
          return NextResponse.redirect(new URL('/dashboard', request.url));
        }
      }

      // Role-based access control for lecturer-only routes
      const lecturerOnlyRoutes = ['/analytics', '/supervision'];
      const isLecturerOnlyRoute = lecturerOnlyRoutes.some(route => 
        pathWithoutLocale.startsWith(route)
      );

      if (isLecturerOnlyRoute && !['LECTURER', 'ADMIN'].includes(token.role as string)) {
        if (isProtectedApiRoute) {
          return NextResponse.json(
            { error: 'Lecturer access required' },
            { status: 403 }
          );
        } else {
          return NextResponse.redirect(new URL('/dashboard', request.url));
        }
      }

    } catch (error) {
      console.error('Middleware authentication error:', error);
      
      if (isProtectedApiRoute) {
        return NextResponse.json(
          { error: 'Authentication error' },
          { status: 401 }
        );
      } else {
        return NextResponse.redirect(new URL('/auth/signin', request.url));
      }
    }
  }

  // Apply security headers and CORS to all responses
  return NextResponse.next();
}

// Configure which routes the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};