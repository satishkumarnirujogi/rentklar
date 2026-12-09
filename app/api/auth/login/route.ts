import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const LoginSchema = z.object({
  email: z.string().trim().email(),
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

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const locale = parsed.data.locale ?? "en";
  const redirectUrl = new URL("/auth/callback", resolveOrigin(request));
  redirectUrl.searchParams.set("locale", locale);

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: redirectUrl.toString() },
  });

  if (error) {
    return NextResponse.json({ error: "otp_failed" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
