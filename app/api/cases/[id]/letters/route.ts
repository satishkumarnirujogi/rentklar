import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { z } from "zod";
import {
  requireCaseOwner,
  UnauthorizedCaseError,
} from "@/lib/auth/case-owner";
import { buildObjectionLetter } from "@/lib/letters/objection";
import { LetterPdfDocument } from "@/lib/letters/pdf";
import { buildReceiptsLetter } from "@/lib/letters/receipts";
import type { SelectableReceiptItem } from "@/lib/letters/types";
import type { Finding, FindingStatus, RuleId } from "@/lib/schemas/finding";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const CreateLetterSchema = z.object({
  type: z.enum(["objection", "receipts"]),
  tenantName: z.string().trim().min(1).max(120),
  tenantAddress: z.string().trim().min(1).max(300),
  landlordName: z.string().trim().min(1).max(120),
  landlordAddress: z.string().trim().min(1).max(300),
  flatAddress: z.string().trim().min(1).max(300),
  city: z.string().trim().min(1).max(80),
  today: z.string().regex(ISO_DATE),
  replyBy: z.string().regex(ISO_DATE),
  selectedFindingIndices: z.array(z.number().int().min(0)).optional(),
  selectedItemIndices: z.array(z.number().int().min(0)).optional(),
});

export async function POST(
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

  const parsed = CreateLetterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const admin = createAdminClient();
  const [{ data: check }, { data: billRow }, { data: itemRows }, { data: findingRows }] =
    await Promise.all([
      admin.from("checks").select("received_on, keep_documents, created_at").eq("id", id).maybeSingle(),
      admin.from("bills").select("period_start, period_end, bill_date").eq("check_id", id).maybeSingle(),
      admin.from("bill_items").select("item_index, name_de, name_en, tenant_share_eur").eq("check_id", id).order("item_index", { ascending: true }),
      admin.from("findings").select("*").eq("check_id", id),
    ]);

  if (!check || !billRow) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const data = parsed.data;
  const billCtx = {
    periodStart: String(billRow.period_start),
    periodEnd: String(billRow.period_end),
    billDate: billRow.bill_date ? String(billRow.bill_date) : String(check.received_on),
    receivedOn: String(check.received_on),
  };

  const allFindings: Finding[] = (findingRows ?? []).map((row) => ({
    ruleId: String(row.rule_id) as RuleId,
    status: String(row.status) as FindingStatus,
    amountAtRiskEur: Number(row.amount_at_risk_eur),
    itemsAffected: Array.isArray(row.items_affected)
      ? row.items_affected.map((n: unknown) => Number(n))
      : [],
    summaryKey: String(row.summary_en),
    explanationKey: String(row.explanation_en),
    values: (row.values ?? {}) as Record<string, string | number>,
    legalRef: String(row.legal_ref),
  }));

  const eligibleFindings = allFindings.filter((f) => f.ruleId !== "R8");
  const selectedFindings =
    data.selectedFindingIndices !== undefined
      ? eligibleFindings.filter((_, idx) => data.selectedFindingIndices!.includes(idx))
      : eligibleFindings;

  const allItems: SelectableReceiptItem[] = (itemRows ?? []).map((row) => ({
    index: Number(row.item_index),
    nameDe: String(row.name_de),
    nameEn: String(row.name_en || row.name_de),
    amountEur: Number(row.tenant_share_eur),
  }));

  const selectedItems =
    data.selectedItemIndices !== undefined
      ? allItems.filter((item) => data.selectedItemIndices!.includes(item.index))
      : allItems;

  const built =
    data.type === "objection"
      ? buildObjectionLetter({
          address: data,
          bill: billCtx,
          selectedFindings,
        })
      : buildReceiptsLetter({
          address: data,
          bill: billCtx,
          selectedItems,
        });

  const pdfBuffer = await renderToBuffer(LetterPdfDocument({ letter: built }));
  const pdfPath = `${id}/letter-${data.type}-${Date.now()}.pdf`;

  const { error: uploadError } = await admin.storage
    .from("documents")
    .upload(pdfPath, pdfBuffer, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json({ error: "storage_error" }, { status: 500 });
  }

  const docDeleteAfter = check.keep_documents
    ? null
    : new Date(Date.now() + 30 * 86_400_000).toISOString();

  await admin.from("documents").insert({
    check_id: id,
    kind: "letter",
    storage_path: pdfPath,
    pages: 1,
    delete_after: docDeleteAfter,
  });

  const { data: letterRow, error: letterErr } = await admin
    .from("letters")
    .insert({
      check_id: id,
      type: data.type,
      pdf_path: pdfPath,
    })
    .select("id")
    .single();

  if (letterErr || !letterRow) {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  await admin
    .from("checks")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", id);

  const { data: signed } = await admin.storage
    .from("documents")
    .createSignedUrl(pdfPath, 60);

  return NextResponse.json({
    letterId: String(letterRow.id),
    pdfUrl: signed?.signedUrl ?? null,
  });
}
