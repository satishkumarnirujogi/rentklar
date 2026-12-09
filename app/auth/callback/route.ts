import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  CHECK_COOKIE_NAME,
  verifyCheckCookiePayload,
} from "@/lib/auth/check-cookie-core";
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

  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
  } else if (tokenHash && otpType) {
    await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let targetPath = `/${locale}/auth`;

  if (user) {
    let checkId = url.searchParams.get("checkId") ?? pending.checkId ?? null;
    const keepDocuments =
      url.searchParams.get("keepDocuments") !== null
        ? url.searchParams.get("keepDocuments") === "1"
        : Boolean(pending.keepDocuments);
    const remindersEnabled =
      url.searchParams.get("reminders") !== null
        ? url.searchParams.get("reminders") !== "0"
        : pending.remindersEnabled !== false;

    if (!checkId || !UuidSchema.safeParse(checkId).success) {
      const secret = process.env.APP_SECRET ?? "";
      const guestIds = verifyCheckCookiePayload(
        request.cookies.get(CHECK_COOKIE_NAME)?.value,
        secret,
      );
      const latestGuest = guestIds[guestIds.length - 1];
      if (latestGuest && UuidSchema.safeParse(latestGuest).success) {
        checkId = latestGuest;
      }
    }

    if (checkId && UuidSchema.safeParse(checkId).success) {
      const attached = await attachCheckToUser({
        checkId,
        userId: user.id,
        keepDocuments,
        remindersEnabled,
      });
      targetPath = attached ? `/${locale}/case/${checkId}` : `/${locale}/case`;
    } else {
      targetPath = `/${locale}/case`;
    }
  }

  const response = NextResponse.redirect(new URL(targetPath, url.origin));
  for (const { name, value, options } of cookiesToApply) {
    response.cookies.set(name, value, options);
  }
  response.cookies.delete(PENDING_SAVE_COOKIE);
  return response;
}
