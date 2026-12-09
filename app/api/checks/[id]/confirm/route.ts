import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertCheckAccess,
  UnauthorizedCheckError,
} from "@/lib/auth/check-cookie";
import { CostCategorySchema } from "@/lib/categories";
import { runAllRules } from "@/lib/rules";
import { BillItemSchema, BillSchema } from "@/lib/schemas/bill";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();

const ConfirmedItemSchema = BillItemSchema.extend({
  nameEn: z.string().min(1),
  category: CostCategorySchema,
});

const ConfirmedBillPayloadSchema = BillSchema.extend({
  items: z.array(ConfirmedItemSchema).min(1),
});

function extractPageIndex(name: string): number {
  const match = name.match(/^page-(\d+)\.jpg$/i);
  return match?.[1] ? Number.parseInt(match[1], 10) : 999;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  try {
    await assertCheckAccess(id);
  } catch (err) {
    if (err instanceof UnauthorizedCheckError) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "auth_error" }, { status: 500 });
  }

  const admin = createAdminClient();
  const [{ data: check }, { data: billRow }, { data: itemRows }, { data: files }] =
    await Promise.all([
      admin
        .from("checks")
        .select("id, status, flat_size_m2, monthly_advance_eur, received_on, move_in_on")
        .eq("id", id)
        .maybeSingle(),
      admin.from("bills").select("*").eq("check_id", id).maybeSingle(),
      admin
        .from("bill_items")
        .select("*")
        .eq("check_id", id)
        .order("item_index", { ascending: true }),
      admin.storage.from("documents").list(id, { limit: 50 }),
    ]);

  if (!check || !billRow) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const pageFiles = (files ?? [])
    .filter((f) => /^page-\d+\.jpg$/i.test(f.name))
    .sort((a, b) => extractPageIndex(a.name) - extractPageIndex(b.name));

  const pageUrls: string[] = [];
  for (const page of pageFiles) {
    const { data: signed } = await admin.storage
      .from("documents")
      .createSignedUrl(`${id}/${page.name}`, 60);
    if (signed?.signedUrl) {
      pageUrls.push(signed.signedUrl);
    }
  }

  const { data: signedPdf } = await admin.storage
    .from("documents")
    .createSignedUrl(`${id}/bill.pdf`, 60);

  const rawJson = (billRow.raw_json ?? {}) as {
    crossCheckFlags?: { mismatchedAmounts: number[]; mismatchedDates: string[] };
    fieldConfidence?: Record<string, number>;
  };

  const bill = {
    periodStart: String(billRow.period_start),
    periodEnd: String(billRow.period_end),
    billDate: billRow.bill_date ? String(billRow.bill_date) : null,
    totalCostEur: Number(billRow.total_cost_eur),
    advancesPaidEur: Number(billRow.advances_eur),
    balanceEur: Number(billRow.balance_eur),
    heatingType: String(billRow.heating_type),
    heating: {
      totalEur:
        billRow.heating_total_eur === null
          ? null
          : Number(billRow.heating_total_eur),
      consumptionSharePct:
        billRow.heating_consumption_pct === null
          ? null
          : Number(billRow.heating_consumption_pct),
      areaSharePct:
        billRow.heating_area_pct === null ? null : Number(billRow.heating_area_pct),
      co2InfoPresent: Boolean(billRow.co2_info_present),
    },
    items: (itemRows ?? []).map((row) => ({
      nameDe: String(row.name_de),
      nameEn: String(row.name_en || row.name_de),
      category: String(row.category || "other"),
      buildingTotalEur:
        row.building_total_eur === null ? null : Number(row.building_total_eur),
      distributionKey: String(row.key || "unknown"),
      keyDetail: row.key_detail === null ? null : String(row.key_detail),
      tenantShareEur: Number(row.tenant_share_eur),
      estimated: Boolean(row.estimated),
      confidence: Number(row.confidence ?? 1),
      sourcePage: Number(row.source_page ?? 1),
    })),
    fieldConfidence: rawJson.fieldConfidence ?? {},
  };

  return NextResponse.json({
    check,
    bill,
    crossCheckFlags: rawJson.crossCheckFlags ?? {
      mismatchedAmounts: [],
      mismatchedDates: [],
    },
    viewer: {
      pdfUrl: signedPdf?.signedUrl ?? null,
      pageUrls,
    },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  try {
    await assertCheckAccess(id);
  } catch (err) {
    if (err instanceof UnauthorizedCheckError) {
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

  const parsed = ConfirmedBillPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const bill = parsed.data;
  const admin = createAdminClient();

  const [{ data: checkRow }, { data: existingBill }] = await Promise.all([
    admin
      .from("checks")
      .select("flat_size_m2, monthly_advance_eur, received_on, move_in_on")
      .eq("id", id)
      .maybeSingle(),
    admin.from("bills").select("raw_json").eq("check_id", id).maybeSingle(),
  ]);

  if (!checkRow) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { error: billUpdateError } = await admin.from("bills").upsert(
    {
      check_id: id,
      period_start: bill.periodStart,
      period_end: bill.periodEnd,
      bill_date: bill.billDate,
      total_cost_eur: bill.totalCostEur,
      advances_eur: bill.advancesPaidEur,
      balance_eur: bill.balanceEur,
      heating_type: bill.heatingType,
      heating_total_eur: bill.heating.totalEur,
      heating_consumption_pct: bill.heating.consumptionSharePct,
      heating_area_pct: bill.heating.areaSharePct,
      co2_info_present: bill.heating.co2InfoPresent,
      raw_json: existingBill?.raw_json ?? { fieldConfidence: bill.fieldConfidence },
    },
    { onConflict: "check_id" },
  );

  if (billUpdateError) {
    console.error(`Failed updating confirmed bill for check ${id}`);
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  await admin.from("bill_items").delete().eq("check_id", id);

  const itemRows = bill.items.map((item, idx) => ({
    check_id: id,
    item_index: idx,
    name_de: item.nameDe,
    name_en: item.nameEn,
    category: item.category,
    building_total_eur: item.buildingTotalEur,
    key: item.distributionKey,
    key_detail: item.keyDetail,
    tenant_share_eur: item.tenantShareEur,
    estimated: item.estimated,
    confidence: item.confidence,
    source_page: item.sourcePage,
  }));

  const { error: itemsError } = await admin.from("bill_items").insert(itemRows);
  if (itemsError) {
    console.error(`Failed saving confirmed items for check ${id}`);
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  const engineResult = runAllRules({
    bill,
    flatSizeM2:
      checkRow.flat_size_m2 === null ? null : Number(checkRow.flat_size_m2),
    monthlyAdvanceEur:
      checkRow.monthly_advance_eur === null
        ? null
        : Number(checkRow.monthly_advance_eur),
    receivedOn: String(checkRow.received_on),
    moveInOn: checkRow.move_in_on ? String(checkRow.move_in_on) : null,
  });

  await admin.from("findings").delete().eq("check_id", id);

  if (engineResult.findings.length > 0) {
    const findingRows = engineResult.findings.map((f) => ({
      check_id: id,
      rule_id: f.ruleId,
      status: f.status,
      amount_at_risk_eur: f.amountAtRiskEur,
      items_affected: f.itemsAffected,
      summary_en: f.summaryKey,
      explanation_en: f.explanationKey,
      values: f.values,
      legal_ref: f.legalRef,
    }));

    const { error: findingsError } = await admin
      .from("findings")
      .insert(findingRows);
    if (findingsError) {
      console.error(`Failed saving findings for check ${id}`);
      return NextResponse.json({ error: "db_error" }, { status: 500 });
    }
  }

  await admin
    .from("checks")
    .update({
      status: "checked",
      last_activity_at: new Date().toISOString(),
    })
    .eq("id", id);

  return NextResponse.json({
    ok: true,
    checkId: id,
    findings: engineResult.findings,
    savingsUpToEur: engineResult.savingsUpToEur,
  });
}
