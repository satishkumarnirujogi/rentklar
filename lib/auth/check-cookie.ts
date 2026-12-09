import "server-only";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CHECK_COOKIE_NAME,
  CHECK_COOKIE_TTL_SECONDS,
  signCheckCookiePayload,
  verifyCheckCookiePayload,
} from "./check-cookie-core";

function getAppSecret(): string {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("Missing or weak APP_SECRET environment variable");
  }
  return secret;
}

/** Appends a check ID to the HTTP-only signed guest cookie. */
export async function grantCheckCookie(checkId: string): Promise<void> {
  const cookieStore = await cookies();
  const secret = getAppSecret();
  const existing = verifyCheckCookiePayload(
    cookieStore.get(CHECK_COOKIE_NAME)?.value,
    secret,
  );
  const value = signCheckCookiePayload([...existing, checkId], secret);

  cookieStore.set(CHECK_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CHECK_COOKIE_TTL_SECONDS,
  });
}

/** Checks whether the caller holds a valid guest cookie or owns the saved check. */
export async function hasCheckAccess(checkId: string): Promise<boolean> {
  const cookieStore = await cookies();
  const secret = getAppSecret();
  const guestIds = verifyCheckCookiePayload(
    cookieStore.get(CHECK_COOKIE_NAME)?.value,
    secret,
  );
  if (guestIds.includes(checkId)) {
    return true;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;

    const admin = createAdminClient();
    const { data } = await admin
      .from("checks")
      .select("user_id")
      .eq("id", checkId)
      .maybeSingle();

    return data?.user_id === user.id;
  } catch {
    return false;
  }
}

export class UnauthorizedCheckError extends Error {
  constructor() {
    super("Unauthorized access to check");
  }
}

/** Throws UnauthorizedCheckError if caller lacks guest cookie or owner access. */
export async function assertCheckAccess(checkId: string): Promise<void> {
  const allowed = await hasCheckAccess(checkId);
  if (!allowed) {
    throw new UnauthorizedCheckError();
  }
}
