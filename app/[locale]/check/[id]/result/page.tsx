import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResultView } from "@/components/check/result-view";
import type { StoredFinding } from "@/components/check/item-card";
import { Stepper } from "@/components/check/stepper";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { hasCheckAccess } from "@/lib/auth/check-cookie";
import type { CostCategory } from "@/lib/categories";
import { runAllRules } from "@/lib/rules";
import {
  addMonthsIso,
  countBillingMonths,
  roundEur,
  type RuleBillItem,
} from "@/lib/rules/types";
import type { HeatingType } from "@/lib/schemas/bill";
import type { FindingStatus, RuleId } from "@/lib/schemas/finding";
import { createAdminClient } from "@/lib/supabase/admin";

interface ResultPageProps {
  params: Promise<{ locale: string; id: string }>;
}

function diffDaysUtc(fromIso: string, toIso: string): number {
  const from = Date.parse(`${fromIso}T00:00:00Z`);
  const to = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000);
}

export default async function ResultPage({ params }: ResultPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("result");
  const allowed = await hasCheckAccess(id);

  if (!allowed) {
    return (
      <section className="mx-auto max-w-[720px]">
        <Stepper current="result" />
        <Card>
          <CardContent className="flex flex-col gap-4">
            <p className="text-base text-[#C93B3B]">{t("notFound")}</p>
            <Link href="/check/upload" className="text-base font-medium text-[#1F4FD8] hover:underline">
              {t("backToUpload")}
            </Link>
          </CardContent>
        </Card>
      </section>
    );
  }

  const admin = createAdminClient();
  const [{ data: check }, { data: billRow }, { data: itemRows }, { data: findingRows }] =
    await Promise.all([
      admin
        .from("checks")
        .select("user_id, flat_size_m2, monthly_advance_eur, received_on, move_in_on")
        .eq("id", id)
        .maybeSingle(),
      admin.from("bills").select("*").eq("check_id", id).maybeSingle(),
      admin
        .from("bill_items")
        .select("*")
        .eq("check_id", id)
        .order("item_index", { ascending: true }),
      admin.from("findings").select("*").eq("check_id", id),
    ]);

  if (!check || !billRow) {
    return (
      <section className="mx-auto max-w-[720px]">
        <Stepper current="result" />
        <Card>
          <CardContent className="flex flex-col gap-4">
            <p className="text-base text-[#C93B3B]">{t("notFound")}</p>
            <Link href="/check/upload" className="text-base font-medium text-[#1F4FD8] hover:underline">
              {t("backToUpload")}
            </Link>
          </CardContent>
        </Card>
      </section>
    );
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

  const periodStart = String(billRow.period_start);
  const periodEnd = String(billRow.period_end);
  const totalCostEur = Number(billRow.total_cost_eur);
  const receivedOn = String(check.received_on);
  const flatSizeM2 =
    check.flat_size_m2 === null ? null : Number(check.flat_size_m2);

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
      advancesPaidEur: Number(billRow.advances_eur),
      balanceEur: Number(billRow.balance_eur),
      heatingType: String(billRow.heating_type) as HeatingType,
      heating: {
        totalEur:
          billRow.heating_total_eur === null ? null : Number(billRow.heating_total_eur),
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

  const storedFindings: StoredFinding[] =
    findingRows && findingRows.length > 0
      ? findingRows.map((row) => ({
          id: String(row.id),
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
        }))
      : engine.findings;

  const todayIso = new Date().toISOString().slice(0, 10);
  const objectionDeadline = addMonthsIso(receivedOn, 12);
  const daysLeft = diffDaysUtc(todayIso, objectionDeadline);
  const months = Math.max(1, countBillingMonths(periodStart, periodEnd));
  const perM2Month =
    flatSizeM2 && flatSizeM2 > 0
      ? roundEur(totalCostEur / (flatSizeM2 * months))
      : null;

  const rawJson = (billRow.raw_json ?? {}) as {
    contractCheck?: { referencesBetrKV?: boolean; listedCostTypes?: string[] };
  };
  const contractCheck = rawJson.contractCheck;
  const contractMissingIndices =
    contractCheck && !contractCheck.referencesBetrKV
      ? items
          .map((item, idx) =>
            contractCheck.listedCostTypes?.includes(item.category) ? -1 : idx,
          )
          .filter((idx) => idx >= 0)
      : [];

  return (
    <section className="flex flex-col gap-4">
      <Stepper current="result" />
      <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>
      <ResultView
        checkId={id}
        isGuest={check.user_id === null}
        periodStart={periodStart}
        periodEnd={periodEnd}
        receivedOn={receivedOn}
        todayIso={todayIso}
        objectionDeadline={objectionDeadline}
        daysLeft={daysLeft}
        totalCostEur={totalCostEur}
        savingsUpToEur={engine.savingsUpToEur}
        perM2Month={perM2Month}
        items={items}
        findings={storedFindings}
        contractMissingIndices={contractMissingIndices}
      />
    </section>
  );
}
