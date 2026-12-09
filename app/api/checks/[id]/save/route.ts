import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertCheckAccess,
  UnauthorizedCheckError,
} from "@/lib/auth/check-cookie";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();
const SaveCaseSchema = z.object({
  email: z.string().trim().email(),
  remindersEnabled: z.boolean(),
  consentStore: z.literal(true),
  keepDocuments: z.boolean(),
  locale: z.enum(["en", "de"]).optional(),
});

function resolveOrigin(request: Request): string {
  const originHeader = request.headers.get("origin");
  if (originHeader) return originHeader;

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  if (host) return `${proto}://${host}`;

  return new URL(request.url).origin;
}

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
  const origin = resolveOrigin(request);
  const redirectUrl = new URL("/auth/callback", origin);
  redirectUrl.searchParams.set("checkId", id);
  redirectUrl.searchParams.set("keepDocuments", keepDocuments ? "1" : "0");
  redirectUrl.searchParams.set("reminders", remindersEnabled ? "1" : "0");
  redirectUrl.searchParams.set("locale", locale ?? "en");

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

  return NextResponse.json({ ok: true });
}
