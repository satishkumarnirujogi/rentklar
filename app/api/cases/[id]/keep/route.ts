import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyEmailToken } from "@/lib/auth/email-token";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  const secret = process.env.APP_SECRET ?? "";

  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.redirect(new URL("/en", url.origin));
  }

  const verifiedId = verifyEmailToken(token, "keep_case", secret);
  if (verifiedId !== id) {
    return NextResponse.redirect(new URL("/en", url.origin));
  }

  const admin = createAdminClient();
  await admin
    .from("checks")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", id);

  return NextResponse.redirect(new URL(`/en/case/${id}`, url.origin));
}
