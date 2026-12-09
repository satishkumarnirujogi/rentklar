import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCaseOwner } from "@/lib/auth/case-owner";
import { verifyEmailToken } from "@/lib/auth/email-token";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();
const OutcomeSchema = z.object({
  result: z.enum(["corrected", "waiting", "refused"]),
  savedEur: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.coerce.number().min(0).max(100000).nullable(),
  ),
  token: z.string().optional(),
});

async function isAuthorized(caseId: string, token?: string): Promise<boolean> {
  const secret = process.env.APP_SECRET ?? "";
  if (token && secret) {
    const verifiedId = verifyEmailToken(token, "outcome", secret);
    if (verifiedId === caseId) return true;
  }
  try {
    await requireCaseOwner(caseId);
    return true;
  } catch {
    return false;
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = OutcomeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const allowed = await isAuthorized(id, parsed.data.token);
  if (!allowed) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  const savedEur =
    parsed.data.result === "corrected" ? (parsed.data.savedEur ?? 0) : null;

  const { data: prevOutcome } = await admin
    .from("outcomes")
    .select("saved_eur")
    .eq("check_id", id)
    .maybeSingle();

  const { error: upsertErr } = await admin.from("outcomes").upsert(
    {
      check_id: id,
      result: parsed.data.result,
      saved_eur: savedEur,
      reported_at: nowIso,
    },
    { onConflict: "check_id" },
  );

  if (upsertErr) {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  const isClosed =
    parsed.data.result === "corrected" || parsed.data.result === "refused";
  const deleteAfter = isClosed
    ? new Date(Date.now() + 90 * 86_400_000).toISOString()
    : null;

  await admin
    .from("checks")
    .update({
      status: isClosed ? "resolved" : "replied",
      closed_at: isClosed ? nowIso : null,
      data_delete_after: deleteAfter,
      last_activity_at: nowIso,
    })
    .eq("id", id);

  const deltaSaved = Math.max(
    0,
    (savedEur ?? 0) - Number(prevOutcome?.saved_eur ?? 0),
  );
  if (parsed.data.result === "corrected" && deltaSaved > 0) {
    const today = nowIso.slice(0, 10);
    const { data: statsRow } = await admin
      .from("stats_daily")
      .select("checks_count, outcomes_corrected_count, total_saved_eur")
      .eq("day", today)
      .maybeSingle();

    await admin.from("stats_daily").upsert(
      {
        day: today,
        checks_count: Number(statsRow?.checks_count ?? 0),
        outcomes_corrected_count:
          Number(statsRow?.outcomes_corrected_count ?? 0) +
          (prevOutcome ? 0 : 1),
        total_saved_eur: Number(statsRow?.total_saved_eur ?? 0) + deltaSaved,
      },
      { onConflict: "day" },
    );
  }

  const { data: allStats } = await admin
    .from("stats_daily")
    .select("total_saved_eur");
  const totalSavedAllUsersEur = (allStats ?? []).reduce(
    (sum, r) => sum + Number(r.total_saved_eur ?? 0),
    0,
  );

  return NextResponse.json({ ok: true, totalSavedAllUsersEur });
}
