import { NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

export function proxy(request: Parameters<typeof handleI18nRouting>[0]) {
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

  return handleI18nRouting(request);
}

export const config = {
  matcher: ["/((?!api|auth|_next|_vercel|.*\\..*).*)"],
};
