import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  CHECK_COOKIE_NAME,
  verifyCheckCookiePayload,
} from "@/lib/auth/check-cookie-core";
import { verifyEmailToken } from "@/lib/auth/email-token";
import { safeRelativePath } from "@/lib/auth/safe-redirect";
import { attachCheckToUser } from "@/lib/auth/save-check";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();
const PENDING_SAVE_COOKIE = "rk_pending_save";

interface PendingSaveCookie {
  checkId?: string;
  keepDocuments?: boolean;
  remindersEnabled?: boolean;
  locale?: string;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpType = url.searchParams.get("type") as EmailOtpType | null;
  const nextParam = url.searchParams.get("next");

  let pending: PendingSaveCookie = {};
  const pendingRaw = request.cookies.get(PENDING_SAVE_COOKIE)?.value;
  if (pendingRaw) {
    try {
      pending = JSON.parse(pendingRaw) as PendingSaveCookie;
    } catch {
      pending = {};
    }
  }

  const locale =
    url.searchParams.get("locale") === "de" || pending.locale === "de"
      ? "de"
      : "en";

  const cookiesToApply: Array<{
    name: string;
    value: string;
    options: CookieOptions;
  }> = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(list) {
          for (const item of list) {
            cookiesToApply.push(item);
          }
        },
      },
    },
  );

  let authError = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) authError = true;
  } else if (tokenHash && otpType) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });
    if (error) authError = true;
  } else {
    // Implicit-flow links pass tokens in the URL hash (#access_token=...) which only the browser can read.
    return NextResponse.redirect(new URL(`/${locale}/auth/confirm`, url.origin));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let targetPath = `/${locale}/auth?error=confirmation_failed`;

  if (user && !authError) {
    const secret = process.env.APP_SECRET ?? "";
    const guestIds = verifyCheckCookiePayload(
      request.cookies.get(CHECK_COOKIE_NAME)?.value,
      secret,
    );

    // Only attach a check this browser provably had access to: a signed grant from the
    // save-case email, or an ID held in this browser's signed guest cookie.
    const grantedCheckId = verifyEmailToken(
      url.searchParams.get("grant"),
      "save_check",
      secret,
    );
    const requestedCheckId = url.searchParams.get("checkId") ?? pending.checkId ?? null;
    const explicitCheckId =
      grantedCheckId ??
      (requestedCheckId && guestIds.includes(requestedCheckId) ? requestedCheckId : null);
    const keepDocuments =
      url.searchParams.get("keepDocuments") !== null
        ? url.searchParams.get("keepDocuments") === "1"
        : Boolean(pending.keepDocuments);
    const remindersEnabled =
      url.searchParams.get("reminders") !== null
        ? url.searchParams.get("reminders") !== "0"
        : pending.remindersEnabled !== false;

    // A brand-new account confirming in this browser adopts the guest checks made here.
    // Other link types (magic link, recovery) don't, so on a shared computer an existing
    // user can't pick up someone else's guest checks just by signing in.
    if (otpType === "signup") {
      for (const gid of guestIds) {
        if (UuidSchema.safeParse(gid).success && gid !== explicitCheckId) {
          await attachCheckToUser({
            checkId: gid,
            userId: user.id,
            keepDocuments: false,
            remindersEnabled: true,
          });
        }
      }
    }

    const attached =
      explicitCheckId !== null &&
      UuidSchema.safeParse(explicitCheckId).success &&
      (await attachCheckToUser({
        checkId: explicitCheckId,
        userId: user.id,
        keepDocuments,
        remindersEnabled,
      }));

    const safeNext = safeRelativePath(nextParam, url.origin);
    if (otpType === "recovery") {
      targetPath = `/${locale}/auth/reset`;
    } else if (safeNext) {
      targetPath = safeNext;
    } else if (attached) {
      targetPath = `/${locale}/case/${explicitCheckId}`;
    } else {
      targetPath = `/${locale}/account`;
    }
  }

  const response = NextResponse.redirect(new URL(targetPath, url.origin));
  for (const { name, value, options } of cookiesToApply) {
    response.cookies.set(name, value, options);
  }
  response.cookies.delete(PENDING_SAVE_COOKIE);
  return response;
}
