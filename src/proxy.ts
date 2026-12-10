import { type NextRequest, NextResponse } from 'next/server'
import createMiddleware from 'next-intl/middleware'

import { routing } from '@/i18n/routing'

const handleLocaleRouting = createMiddleware(routing)

export default function proxy(request: NextRequest) {
  if (/^\/(?:vi\/|en\/)?(?:wp-admin(?:\/|$)|wp-login\.php\/?$)/i.test(request.nextUrl.pathname)) {
    return new NextResponse(null, { status: 404 })
  }

  return handleLocaleRouting(request)
}

export const config = {
  // Matcher entries are linked with a logical "or", therefore
  // if one of them matches, the middleware will be invoked.
  matcher: [
    // Match all pathnames except for
    // - … if they start with `/api`, `/_next` or `/_vercel`
    // - … the ones containing a dot (e.g. `favicon.ico`)
    '/((?!api|_next|_vercel|.*\\..*).*)',
    '/wp-admin/:path*',
    '/:locale(vi|en)/wp-admin/:path*',
    '/wp-login.php',
    '/:locale(vi|en)/wp-login.php',

    // However, match all pathnames within `/users`, optionally with a locale prefix
    '/([\\w-]+)?/users/(.+)',
  ],
}
