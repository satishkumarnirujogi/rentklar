// Supabase Edge Function: hourly data retention & storage cleanup
// Logs counts only — never logs document contents or personal data.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const DAY_MS = 86_400_000;

Deno.serve(async (req) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authHeader = req.headers.get("authorization") ?? "";

  if (!supabaseUrl || !serviceKey || authHeader !== `Bearer ${serviceKey}`) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // 1. Delete expired individual documents (e.g., 30-day saved-case files when keep_documents=false)
  const { data: expiredDocs } = await admin
    .from("documents")
    .select("id, storage_path")
    .lte("delete_after", nowIso)
    .limit(500);

  let deletedDocs = 0;
  if (expiredDocs && expiredDocs.length > 0) {
    const paths = expiredDocs.map((d) => String(d.storage_path));
    await admin.storage.from("documents").remove(paths);
    const ids = expiredDocs.map((d) => String(d.id));
    await admin.from("documents").delete().in("id", ids);
    deletedDocs = ids.length;
  }

  // 2. Find expired checks (guest 24h, closed 3mo, or inactive 12mo)
  const inactivityCutoff = new Date(nowMs - 365 * DAY_MS).toISOString();
  const guestCutoff = new Date(nowMs - DAY_MS).toISOString();

  const { data: candidateChecks } = await admin
    .from("checks")
    .select("id, user_id, created_at, saved_at, last_activity_at, closed_at, data_delete_after")
    .or(
      `data_delete_after.lte.${nowIso},last_activity_at.lte.${inactivityCutoff},and(user_id.is.null,created_at.lte.${guestCutoff})`,
    )
    .limit(500);

  let deletedChecks = 0;
  const affectedUserIds = new Set<string>();

  if (candidateChecks && candidateChecks.length > 0) {
    const today = nowIso.slice(0, 10);
    const { data: existingStats } = await admin
      .from("stats_daily")
      .select("checks_count, outcomes_corrected_count, total_saved_eur")
      .eq("day", today)
      .maybeSingle();

    await admin.from("stats_daily").upsert(
      {
        day: today,
        checks_count: Number(existingStats?.checks_count ?? 0) + candidateChecks.length,
        outcomes_corrected_count: Number(existingStats?.outcomes_corrected_count ?? 0),
        total_saved_eur: Number(existingStats?.total_saved_eur ?? 0),
      },
      { onConflict: "day" },
    );

    for (const check of candidateChecks) {
      const checkId = String(check.id);
      if (check.user_id) affectedUserIds.add(String(check.user_id));

      const { data: files } = await admin.storage.from("documents").list(checkId, { limit: 100 });
      if (files && files.length > 0) {
        await admin.storage
          .from("documents")
          .remove(files.map((f) => `${checkId}/${f.name}`));
      }
    }

    const checkIds = candidateChecks.map((c) => String(c.id));
    await admin.from("checks").delete().in("id", checkIds);
    deletedChecks = checkIds.length;
  }

  // 3. Delete auth users with zero remaining checks
  let deletedUsers = 0;
  for (const userId of affectedUserIds) {
    const { count } = await admin
      .from("checks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);

    if ((count ?? 0) === 0) {
      await admin.auth.admin.deleteUser(userId);
      deletedUsers += 1;
    }
  }

  console.log(JSON.stringify({ deletedDocs, deletedChecks, deletedUsers }));
  return new Response(
    JSON.stringify({ ok: true, deletedDocs, deletedChecks, deletedUsers }),
    { headers: { "Content-Type": "application/json" } },
  );
});
