import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { z } from "zod";
import {
  assertCheckAccess,
  UnauthorizedCheckError,
} from "@/lib/auth/check-cookie";
import type { CostCategory } from "@/lib/categories";
import { runAllRules } from "@/lib/rules";
import { countBillingMonths, type RuleBillItem } from "@/lib/rules/types";
import type { HeatingType } from "@/lib/schemas/bill";
import { ResultPdfDocument } from "@/lib/pdf/result-pdf";
import { createAdminClient } from "@/lib/supabase/admin";
import enMessages from "@/messages/en.json";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid();

function interpolate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    values[key] !== undefined ? String(values[key]) : `{${key}}`,
  );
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
  const [{ data: check }, { data: billRow }, { data: itemRows }] = await Promise.all([
    admin
      .from("checks")
      .select("flat_size_m2, monthly_advance_eur, received_on, move_in_on")
      .eq("id", id)
      .maybeSingle(),
    admin.from("bills").select("*").eq("check_id", id).maybeSingle(),
    admin
      .from("bill_items")
      .select("*")
      .eq("check_id", id)
      .order("item_index", { ascending: true }),
  ]);

  if (!check || !billRow) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const items: RuleBillItem[] = (itemRows ?? []).map((row) => ({
    nameDe: String(row.name_de),
    nameEn: String(row.name_en || row.name_de),
    category: String(row.category || "other") as CostCategory,
    buildingTotalEur:
      row.building_total_eur === null ? null : Number(row.building_total_eur),
    distributionKey: String(row.key || "unknown") as RuleBillItem["distributionKey"],
    keyDetail: row.key_detail === null ? null : String(row.key_detail),
    tenantShareEur: Number(row.tenant_share_eur),
    estimated: Boolean(row.estimated),
    confidence: Number(row.confidence ?? 1),
    sourcePage: Number(row.source_page ?? 1),
  }));

  const flatSizeM2 =
    check.flat_size_m2 === null ? null : Number(check.flat_size_m2);
  const periodStart = String(billRow.period_start);
  const periodEnd = String(billRow.period_end);
  const totalCostEur = Number(billRow.total_cost_eur);
  const advancesPaidEur = Number(billRow.advances_eur);
  const balanceEur = Number(billRow.balance_eur);
  const receivedOn = String(check.received_on);

  const engine = runAllRules({
    flatSizeM2,
    monthlyAdvanceEur:
      check.monthly_advance_eur === null ? null : Number(check.monthly_advance_eur),
    receivedOn,
    moveInOn: check.move_in_on ? String(check.move_in_on) : null,
    bill: {
      periodStart,
      periodEnd,
      billDate: billRow.bill_date ? String(billRow.bill_date) : null,
      totalCostEur,
      advancesPaidEur,
      balanceEur,
      heatingType: String(billRow.heating_type) as HeatingType,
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
      items,
      fieldConfidence: {},
    },
  });

  const rulesDict = enMessages.rules as unknown as Record<
    string,
    { summary: string; explanation: string }
  >;
  const whatMap = enMessages.rules.whatMap as Record<string, string>;
  const catMap = enMessages.confirm.categories as Record<string, string>;

  const formattedFindings = engine.findings.map((finding) => {
    const template = rulesDict[finding.ruleId] ?? rulesDict.fine!;
    const resolvedValues: Record<string, string | number> = { ...finding.values };
    if (typeof resolvedValues.what === "string" && whatMap[resolvedValues.what]) {
      resolvedValues.what = whatMap[resolvedValues.what]!;
    }
    if (
      typeof resolvedValues.category === "string" &&
      catMap[resolvedValues.category]
    ) {
      resolvedValues.category = catMap[resolvedValues.category]!;
    }
    return {
      finding,
      summary: interpolate(template.summary, resolvedValues),
      explanation: interpolate(template.explanation, resolvedValues),
    };
  });

  const itemSummaries = items.map((item, idx) => {
    const related = formattedFindings.filter((f) =>
      f.finding.itemsAffected.includes(idx),
    );
    const worst =
      related.find((f) => f.finding.status === "likely_error") ?? related[0];
    return {
      item,
      status: worst ? worst.finding.status : ("fine" as const),
      verdict: worst ? worst.summary : (rulesDict.fine?.summary ?? "Looks fine"),
    };
  });

  const months = Math.max(1, countBillingMonths(periodStart, periodEnd));
  const perM2Month =
    flatSizeM2 && flatSizeM2 > 0 ? totalCostEur / (flatSizeM2 * months) : null;

  const pdfBuffer = await renderToBuffer(
    ResultPdfDocument({
      periodStart,
      periodEnd,
      receivedOn,
      objectionDeadline: engine.objectionDeadline,
      totalCostEur,
      advancesPaidEur,
      balanceEur,
      savingsUpToEur: engine.savingsUpToEur,
      perM2Month,
      findings: formattedFindings,
      items: itemSummaries,
    }),
  );

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="rentklar-result.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
