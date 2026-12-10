import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/case-owner";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const DeleteAccountSchema = z.object({
  scope: z.enum(["data", "account"]),
});

/** Deletes all user bill data/files (scope=data) or permanently deletes the entire profile (scope=account). */
export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = DeleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: userChecks } = await admin
    .from("checks")
    .select("id")
    .eq("user_id", user.id);

  const checkIds = (userChecks ?? []).map((row) => String(row.id));

  for (const checkId of checkIds) {
    const { data: files } = await admin.storage.from("documents").list(checkId);
    if (files && files.length > 0) {
      await admin.storage
        .from("documents")
        .remove(files.map((f) => `${checkId}/${f.name}`));
    }
  }

  if (checkIds.length > 0) {
    await admin.from("checks").delete().eq("user_id", user.id);
  }

  if (parsed.data.scope === "account") {
    const { error: deleteUserError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteUserError) {
      return NextResponse.json({ error: "delete_account_failed" }, { status: 500 });
    }
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
    return NextResponse.json({ ok: true, deletedAccount: true, deletedChecks: checkIds.length });
  }

  return NextResponse.json({ ok: true, deletedAccount: false, deletedChecks: checkIds.length });
}
