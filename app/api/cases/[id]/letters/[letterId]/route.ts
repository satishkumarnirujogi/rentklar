import { NextResponse } from "next/server";
import { z } from "zod";
import {
  requireCaseOwner,
  UnauthorizedCaseError,
} from "@/lib/auth/case-owner";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();
const MarkSentSchema = z.object({
  sentOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; letterId: string }> },
) {
  const { id, letterId } = await context.params;
  if (!UuidSchema.safeParse(id).success || !UuidSchema.safeParse(letterId).success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  try {
    await requireCaseOwner(id);
  } catch (err) {
    if (err instanceof UnauthorizedCaseError) {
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

  const parsed = MarkSentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: updateErr } = await admin
    .from("letters")
    .update({ sent_on: parsed.data.sentOn })
    .eq("id", letterId)
    .eq("check_id", id);

  if (updateErr) {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  await admin
    .from("checks")
    .update({
      status: "letter_sent",
      last_activity_at: new Date().toISOString(),
    })
    .eq("id", id);

  const followUpDue = addDaysIso(parsed.data.sentOn, 21);
  const { data: existingReminder } = await admin
    .from("reminders")
    .select("id")
    .eq("check_id", id)
    .eq("kind", "follow_up")
    .maybeSingle();

  if (!existingReminder) {
    await admin.from("reminders").insert({
      check_id: id,
      kind: "follow_up",
      due_on: followUpDue,
    });
  }

  return NextResponse.json({ ok: true });
}
