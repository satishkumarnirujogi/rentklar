import { NextResponse } from "next/server";
import { z } from "zod";
import { extractBillFromDocuments } from "@/lib/ai/extract-bill";
import {
  assertCheckAccess,
  UnauthorizedCheckError,
} from "@/lib/auth/check-cookie";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 60;

const UuidSchema = z.string().uuid();
const ExtractBodySchema = z
  .object({
    forceFallback: z.boolean().optional(),
  })
  .optional();

function extractPageIndex(name: string): number {
  const match = name.match(/^page-(\d+)\.jpg$/i);
  return match?.[1] ? Number.parseInt(match[1], 10) : 999;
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

  let forceFallback = false;
  try {
    const raw = await request.text();
    if (raw.trim()) {
      const parsed = ExtractBodySchema.safeParse(JSON.parse(raw));
      if (parsed.success && parsed.data?.forceFallback) {
        forceFallback = true;
      }
    }
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { data: files, error: listError } = await admin.storage
      .from("documents")
      .list(id, { limit: 50 });

    if (listError || !files || files.length === 0) {
      return NextResponse.json({ error: "documents_not_found" }, { status: 404 });
    }

    const { data: pdfBlob, error: pdfError } = await admin.storage
      .from("documents")
      .download(`${id}/bill.pdf`);

    if (pdfError || !pdfBlob) {
      return NextResponse.json({ error: "bill_pdf_missing" }, { status: 404 });
    }

    const pdfBuffer = Buffer.from(await pdfBlob.arrayBuffer());

    const pageEntries = files
      .filter((f) => /^page-\d+\.jpg$/i.test(f.name))
      .sort((a, b) => extractPageIndex(a.name) - extractPageIndex(b.name));

    const pageImageBuffers: Buffer[] = [];
    for (const entry of pageEntries) {
      const { data: imgBlob } = await admin.storage
        .from("documents")
        .download(`${id}/${entry.name}`);
      if (imgBlob) {
        pageImageBuffers.push(Buffer.from(await imgBlob.arrayBuffer()));
      }
    }

    const outcome = await extractBillFromDocuments({
      pdfBuffer,
      pageImageBuffers,
      forceFallback,
    });

    if (outcome.status === "not_a_bill") {
      return NextResponse.json({ error: "not_a_bill" }, { status: 422 });
    }

    const { bill, items, crossCheckFlags, ocrText } = outcome;

    const { error: billError } = await admin.from("bills").upsert(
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
        raw_json: {
          ocrText,
          crossCheckFlags,
          fieldConfidence: bill.fieldConfidence,
        },
      },
      { onConflict: "check_id" },
    );

    if (billError) {
      console.error(`Failed saving extracted bill for check ${id}`);
      return NextResponse.json({ error: "db_error" }, { status: 500 });
    }

    await admin.from("bill_items").delete().eq("check_id", id);

    const itemRows = items.map((item, idx) => ({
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
      console.error(`Failed saving bill items for check ${id}`);
      return NextResponse.json({ error: "db_error" }, { status: 500 });
    }

    const { data: currentCheck } = await admin
      .from("checks")
      .select("flat_size_m2")
      .eq("id", id)
      .maybeSingle();

    const checkPatch: Record<string, unknown> = {
      status: "extracted",
      last_activity_at: new Date().toISOString(),
    };
    if (currentCheck?.flat_size_m2 === null && bill.flatSizeM2 && bill.flatSizeM2 > 0) {
      checkPatch.flat_size_m2 = bill.flatSizeM2;
    }

    await admin.from("checks").update(checkPatch).eq("id", id);

    return NextResponse.json({ bill, items, crossCheckFlags }, { status: 200 });
  } catch {
    console.error(`Extraction failed for check ${id}`);
    return NextResponse.json({ error: "extraction_failed" }, { status: 502 });
  }
}
