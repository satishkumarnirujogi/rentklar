import "server-only";
import { addMonthsIso } from "@/lib/rules/types";
import { createAdminClient } from "@/lib/supabase/admin";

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

/** Attaches a guest check to an authenticated user and updates document retention + reminders. */
export async function attachCheckToUser(params: {
  checkId: string;
  userId: string;
  keepDocuments: boolean;
  remindersEnabled: boolean;
}): Promise<boolean> {
  const admin = createAdminClient();
  const { data: check } = await admin
    .from("checks")
    .select("id, user_id, received_on")
    .eq("id", params.checkId)
    .maybeSingle();

  if (!check) return false;
  if (check.user_id !== null && check.user_id !== params.userId) {
    return false;
  }

  const nowIso = new Date().toISOString();

  await admin
    .from("checks")
    .update({
      user_id: params.userId,
      saved_at: nowIso,
      last_activity_at: nowIso,
      keep_documents: params.keepDocuments,
      data_delete_after: null,
    })
    .eq("id", params.checkId);

  const { data: docs } = await admin
    .from("documents")
    .select("id, created_at")
    .eq("check_id", params.checkId);

  for (const doc of docs ?? []) {
    await admin
      .from("documents")
      .update({
        delete_after: params.keepDocuments
          ? null
          : addDaysIsoTimestamp(String(doc.created_at), 30),
      })
      .eq("id", doc.id);
  }

  if (params.remindersEnabled) {
    const deadline = addMonthsIso(String(check.received_on), 12);
    const dueOn = subtractDaysIso(deadline, 30);

    const { data: existingReminder } = await admin
      .from("reminders")
      .select("id")
      .eq("check_id", params.checkId)
      .eq("kind", "objection_deadline")
      .maybeSingle();

    if (!existingReminder) {
      await admin.from("reminders").insert({
        check_id: params.checkId,
        kind: "objection_deadline",
        due_on: dueOn,
      });
    }
  }

  return true;
}
