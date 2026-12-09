import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/auth/email-token";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  const secret = process.env.APP_SECRET ?? "";

  const caseId = verifyEmailToken(token, "unsubscribe", secret);
  if (!caseId) {
    return new NextResponse(
      "Invalid or expired unsubscribe link.",
      { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }

  const admin = createAdminClient();
  await admin
    .from("reminders")
    .delete()
    .eq("check_id", caseId)
    .is("sent_at", null);

  return new NextResponse(
    "You have been unsubscribed from further email reminders for this case.",
    { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
