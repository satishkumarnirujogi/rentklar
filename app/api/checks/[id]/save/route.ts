import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/case-owner";
import {
  assertCheckAccess,
  UnauthorizedCheckError,
} from "@/lib/auth/check-cookie";
import { signEmailToken } from "@/lib/auth/email-token";
import { attachCheckToUser } from "@/lib/auth/save-check";
import { resolveAppOrigin } from "@/lib/auth/app-origin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export const PENDING_SAVE_COOKIE = "rk_pending_save";

const UuidSchema = z.string().uuid();
const SaveCaseSchema = z.object({
  email: z.string().trim().email().optional(),
  remindersEnabled: z.boolean().default(true),
  consentStore: z.literal(true).default(true),
  keepDocuments: z.boolean().default(false),
  locale: z.enum(["en", "de"]).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  try {
    await assertCheckAccess(id);
  } catch (err) {
    if (err instanceof UnauthorizedCheckError) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "auth_error" }, { status: 500 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = SaveCaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const { email, remindersEnabled, keepDocuments, locale } = parsed.data;

  // If the user is already signed in, attach the case immediately without sending another email.
  const currentUser = await getAuthenticatedUser();
  if (currentUser) {
    const attached = await attachCheckToUser({
      checkId: id,
      userId: currentUser.id,
      keepDocuments,
      remindersEnabled,
    });
    if (!attached) {
      return NextResponse.json({ error: "save_failed" }, { status: 409 });
    }
    return NextResponse.json({ ok: true, savedImmediately: true, caseId: id });
  }

  if (!email) {
    return NextResponse.json({ error: "email_required" }, { status: 400 });
  }

  const resolvedLocale = locale ?? "en";
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 16) {
    return NextResponse.json({ error: "server_misconfigured" }, { status: 500 });
  }
  const redirectUrl = new URL("/auth/callback", resolveAppOrigin(request));
  redirectUrl.searchParams.set("checkId", id);
  // Proves to the callback that this browser had access to the check when the link was requested.
  redirectUrl.searchParams.set(
    "grant",
    signEmailToken({ caseId: id, action: "save_check", ttlSeconds: 60 * 60 * 24 }, secret),
  );
  redirectUrl.searchParams.set("keepDocuments", keepDocuments ? "1" : "0");
  redirectUrl.searchParams.set("reminders", remindersEnabled ? "1" : "0");
  redirectUrl.searchParams.set("locale", resolvedLocale);

  const cookieStore = await cookies();
  cookieStore.set(
    PENDING_SAVE_COOKIE,
    JSON.stringify({
      checkId: id,
      keepDocuments,
      remindersEnabled,
      locale: resolvedLocale,
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60,
    },
  );

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: redirectUrl.toString(),
    },
  });

  if (error) {
    console.error(`Failed sending magic link for check ${id}`);
    return NextResponse.json({ error: "otp_failed" }, { status: 502 });
  }

  return NextResponse.json({ ok: true, savedImmediately: false });
}
