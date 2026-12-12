import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

/**
 * Refreshes the Supabase session on every page request and writes the rotated tokens
 * to both the request (for this render) and the response (for the browser), so the
 * server and browser never hold different refresh tokens.
 */
async function refreshSupabaseSession(request: NextRequest, response: NextResponse) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getClaims validates the JWT and refreshes it when expired. Don't remove.
  await supabase.auth.getClaims();
}

export async function proxy(request: NextRequest) {
  const { searchParams, pathname } = request.nextUrl;
  const hasAuthParam = searchParams.has("code") || searchParams.has("token_hash");
  const isClientAuthPage =
    pathname.endsWith("/auth/reset") || pathname.endsWith("/auth/confirm");
  if (hasAuthParam && !pathname.startsWith("/auth/callback") && !isClientAuthPage) {
    const callbackUrl = new URL("/auth/callback", request.url);
    searchParams.forEach((value, key) => {
      callbackUrl.searchParams.set(key, value);
    });
    if (!callbackUrl.searchParams.has("locale") && pathname.startsWith("/de")) {
      callbackUrl.searchParams.set("locale", "de");
    }
    return NextResponse.redirect(callbackUrl);
  }

  const response = handleI18nRouting(request);
  await refreshSupabaseSession(request, response);
  return response;
}

export const config = {
  matcher: ["/((?!api|auth|_next|_vercel|.*\\..*).*)"],
};
