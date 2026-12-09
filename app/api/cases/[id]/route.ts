import { NextResponse } from "next/server";
import { z } from "zod";
import {
  requireCaseOwner,
  UnauthorizedCaseError,
} from "@/lib/auth/case-owner";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();
const PatchCaseSchema = z.object({
  keepDocuments: z.boolean().optional(),
  closeCase: z.boolean().optional(),
});

function addDaysIso(isoTimestamp: string, days: number): string {
  const ms = Date.parse(isoTimestamp);
  return new Date(ms + days * 86_400_000).toISOString();
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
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

  const parsed = PatchCaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = { last_activity_at: nowIso };

  if (parsed.data.keepDocuments !== undefined) {
    patch.keep_documents = parsed.data.keepDocuments;
    const { data: docs } = await admin
      .from("documents")
      .select("id, created_at")
      .eq("check_id", id);

    for (const doc of docs ?? []) {
      await admin
        .from("documents")
        .update({
          delete_after: parsed.data.keepDocuments
            ? null
            : addDaysIso(String(doc.created_at), 30),
        })
        .eq("id", doc.id);
    }
  }

  if (parsed.data.closeCase) {
    patch.closed_at = nowIso;
    patch.status = "resolved";
    patch.data_delete_after = addDaysIso(nowIso, 90);
  }

  const { error } = await admin.from("checks").update(patch).eq("id", id);
  if (error) {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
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

  const admin = createAdminClient();
  const { data: files } = await admin.storage
    .from("documents")
    .list(id, { limit: 100 });

  if (files && files.length > 0) {
    const paths = files.map((f) => `${id}/${f.name}`);
    await admin.storage.from("documents").remove(paths);
  }

  const { error } = await admin.from("checks").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
