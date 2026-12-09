// Supabase Edge Function: daily deadline, follow-up, and inactivity warning emails via Resend
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const DAY_MS = 86_400_000;

function toBase64Url(bytes: Uint8Array): string {
  const bin = Array.from(bytes, (b) => String.fromCharCode(b)).join("");
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function signEmailToken(
  caseId: string,
  action: "outcome" | "unsubscribe" | "keep_case",
  secret: string,
): Promise<string> {
  const payload = {
    caseId,
    action,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 60,
  };
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(encoded));
  return `${encoded}.${toBase64Url(new Uint8Array(sig))}`;
}

async function sendResendEmail(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });
  return res.ok;
}

Deno.serve(async (req) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const resendKey = Deno.env.get("RESEND_API_KEY") ?? "";
  const appSecret = Deno.env.get("APP_SECRET") ?? "";
  const appUrl = (Deno.env.get("APP_BASE_URL") ?? "https://rentklar.vercel.app").replace(/\/$/, "");
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") ?? "RentKlar <onboarding@resend.dev>";

  const authHeader = req.headers.get("authorization") ?? "";
  if (!supabaseUrl || !serviceKey || authHeader !== `Bearer ${serviceKey}`) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
  }

  if (!resendKey || !appSecret) {
    return new Response(JSON.stringify({ skipped: "missing_resend_or_secret" }), { status: 200 });
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const nowMs = Date.now();
  const today = new Date(nowMs).toISOString().slice(0, 10);

  // Queue 14-day inactivity warnings for open saved cases
  const warnWindowStart = new Date(nowMs - 365 * DAY_MS).toISOString();
  const warnWindowEnd = new Date(nowMs - (365 - 14) * DAY_MS).toISOString();
  const { data: inactiveCases } = await admin
    .from("checks")
    .select("id")
    .not("user_id", "is", null)
    .is("closed_at", null)
    .gt("last_activity_at", warnWindowStart)
    .lte("last_activity_at", warnWindowEnd);

  for (const c of inactiveCases ?? []) {
    const checkId = String(c.id);
    const { data: existing } = await admin
      .from("reminders")
      .select("id")
      .eq("check_id", checkId)
      .eq("kind", "inactivity_warning")
      .maybeSingle();

    if (!existing) {
      await admin.from("reminders").insert({
        check_id: checkId,
        kind: "inactivity_warning",
        due_on: today,
      });
    }
  }

  const { data: dueReminders } = await admin
    .from("reminders")
    .select("id, check_id, kind")
    .lte("due_on", today)
    .is("sent_at", null)
    .limit(200);

  let sentCount = 0;

  for (const rem of dueReminders ?? []) {
    const checkId = String(rem.check_id);
    const kind = String(rem.kind);

    if (kind === "follow_up") {
      const { data: outcome } = await admin
        .from("outcomes")
        .select("id")
        .eq("check_id", checkId)
        .maybeSingle();
      if (outcome) {
        await admin.from("reminders").update({ sent_at: new Date().toISOString() }).eq("id", rem.id);
        continue;
      }
    }

    const { data: check } = await admin
      .from("checks")
      .select("user_id")
      .eq("id", checkId)
      .maybeSingle();
    if (!check?.user_id) continue;

    const { data: userRes } = await admin.auth.admin.getUserById(String(check.user_id));
    const email = userRes.user?.email;
    if (!email) continue;

    const unsubToken = await signEmailToken(checkId, "unsubscribe", appSecret);
    const unsubUrl = `${appUrl}/api/reminders/unsubscribe?token=${encodeURIComponent(unsubToken)}`;

    let subject = "RentKlar reminder";
    let body = "";

    if (kind === "objection_deadline") {
      subject = "30 days left to object to your Nebenkosten bill";
      body = `<p>Your 12-month objection deadline for your saved RentKlar case is in 30 days.</p><p><a href="${appUrl}/en/case/${checkId}">Open your case dashboard</a></p>`;
    } else if (kind === "follow_up") {
      const outcomeToken = await signEmailToken(checkId, "outcome", appSecret);
      const outcomeUrl = `${appUrl}/en/case/${checkId}/outcome?token=${encodeURIComponent(outcomeToken)}`;
      subject = "Any update from your landlord?";
      body = `<p>It has been 3 weeks since you marked your letter as sent. Let us know what happened—no login needed:</p><p><a href="${outcomeUrl}">Record outcome</a></p>`;
    } else {
      const keepToken = await signEmailToken(checkId, "keep_case", appSecret);
      const keepUrl = `${appUrl}/api/cases/${checkId}/keep?token=${encodeURIComponent(keepToken)}`;
      subject = "Your RentKlar case will be deleted in 14 days";
      body = `<p>Your saved case has been inactive for almost 12 months. Click below to keep it open:</p><p><a href="${keepUrl}">Keep my case</a></p>`;
    }

    const html = `${body}<hr/><p style="font-size:12px;color:#6B6B6B;"><a href="${unsubUrl}">Unsubscribe from reminders</a></p>`;
    const ok = await sendResendEmail({ apiKey: resendKey, from: fromEmail, to: email, subject, html });
    if (ok) {
      await admin.from("reminders").update({ sent_at: new Date().toISOString() }).eq("id", rem.id);
      sentCount += 1;
    }
  }

  console.log(JSON.stringify({ sentCount }));
  return new Response(JSON.stringify({ ok: true, sentCount }), {
    headers: { "Content-Type": "application/json" },
  });
});
