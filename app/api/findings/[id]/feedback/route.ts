import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertCheckAccess,
  UnauthorizedCheckError,
} from "@/lib/auth/check-cookie";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();
const FeedbackBodySchema = z.object({
  helpful: z.boolean(),
  note: z.string().max(500).optional(),
});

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

  const parsed = FeedbackBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: finding } = await admin
    .from("findings")
    .select("id, check_id")
    .eq("id", id)
    .maybeSingle();

  if (!finding) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  try {
    await assertCheckAccess(String(finding.check_id));
  } catch (err) {
    if (err instanceof UnauthorizedCheckError) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "auth_error" }, { status: 500 });
  }

  const { error } = await admin.from("feedback").insert({
    finding_id: id,
    helpful: parsed.data.helpful,
    note: parsed.data.note ?? null,
  });

  if (error) {
    console.error(`Failed saving feedback for finding ${id}`);
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
