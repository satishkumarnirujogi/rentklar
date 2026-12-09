import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { z } from "zod";
import { addMonthsIso } from "@/lib/rules/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();

function subtractDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() - days);
  return dt.toISOString().slice(0, 10);
}

function addDaysIsoTimestamp(isoTimestamp: string, days: number): string {
  const ms = Date.parse(isoTimestamp);
  return new Date(ms + days * 86_400_000).toISOString();
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpType = url.searchParams.get("type") as EmailOtpType | null;
  const checkId = url.searchParams.get("checkId");
  const keepDocuments = url.searchParams.get("keepDocuments") === "1";
  const remindersEnabled = url.searchParams.get("reminders") !== "0";
  const locale = url.searchParams.get("locale") === "de" ? "de" : "en";

  const supabase = await createServerSupabaseClient();

  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
  } else if (tokenHash && otpType) {
    await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL(`/${locale}`, url.origin));
  }

  if (checkId && UuidSchema.safeParse(checkId).success) {
    const admin = createAdminClient();
    const { data: check } = await admin
      .from("checks")
      .select("id, user_id, received_on")
      .eq("id", checkId)
      .maybeSingle();

    if (check && (check.user_id === null || check.user_id === user.id)) {
      const nowIso = new Date().toISOString();

      await admin
        .from("checks")
        .update({
          user_id: user.id,
          saved_at: nowIso,
          last_activity_at: nowIso,
          keep_documents: keepDocuments,
          data_delete_after: null,
        })
        .eq("id", checkId);

      const { data: docs } = await admin
        .from("documents")
        .select("id, created_at")
        .eq("check_id", checkId);

      for (const doc of docs ?? []) {
        await admin
          .from("documents")
          .update({
            delete_after: keepDocuments
              ? null
              : addDaysIsoTimestamp(String(doc.created_at), 30),
          })
          .eq("id", doc.id);
      }

      if (remindersEnabled) {
        const deadline = addMonthsIso(String(check.received_on), 12);
        const dueOn = subtractDaysIso(deadline, 30);

        const { data: existingReminder } = await admin
          .from("reminders")
          .select("id")
          .eq("check_id", checkId)
          .eq("kind", "objection_deadline")
          .maybeSingle();

        if (!existingReminder) {
          await admin.from("reminders").insert({
            check_id: checkId,
            kind: "objection_deadline",
            due_on: dueOn,
          });
        }
      }

      return NextResponse.redirect(new URL(`/${locale}/case/${checkId}`, url.origin));
    }
  }

  return NextResponse.redirect(new URL(`/${locale}/case`, url.origin));
}
