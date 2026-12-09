import { getTranslations, setRequestLocale } from "next-intl/server";
import { CaseDashboard } from "@/components/case/case-dashboard";
import { redirect } from "@/i18n/navigation";
import { requireCaseOwner } from "@/lib/auth/case-owner";
import type { CostCategory } from "@/lib/categories";
import { runAllRules } from "@/lib/rules";
import { addMonthsIso, type RuleBillItem } from "@/lib/rules/types";
import type { HeatingType } from "@/lib/schemas/bill";
import { createAdminClient } from "@/lib/supabase/admin";

interface CasePageProps {
  params: Promise<{ locale: string; id: string }>;
}

function diffDaysUtc(fromIso: string, toIso: string): number {
  return Math.round(
    (Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) /
      86_400_000,
  );
}

export default async function CasePage({ params }: CasePageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  try {
    await requireCaseOwner(id);
  } catch {
    redirect({ href: "/", locale });
    return null;
  }

  const t = await getTranslations("caseDashboard");
  const admin = createAdminClient();
  const [
    { data: check },
    { data: billRow },
    { data: itemRows },
    { data: docs },
    { data: letters },
  ] = await Promise.all([
    admin.from("checks").select("*").eq("id", id).maybeSingle(),
    admin.from("bills").select("*").eq("check_id", id).maybeSingle(),
    admin
      .from("bill_items")
      .select("*")
      .eq("check_id", id)
      .order("item_index", { ascending: true }),
    admin.from("documents").select("kind, delete_after").eq("check_id", id),
    admin
      .from("letters")
      .select("sent_on")
      .eq("check_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!check || !billRow) {
    redirect({ href: `/check/${id}/result`, locale });
    return null;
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

  const engine = runAllRules({
    flatSizeM2:
      check.flat_size_m2 === null ? null : Number(check.flat_size_m2),
    monthlyAdvanceEur:
      check.monthly_advance_eur === null ? null : Number(check.monthly_advance_eur),
    receivedOn: String(check.received_on),
    moveInOn: check.move_in_on ? String(check.move_in_on) : null,
    bill: {
      periodStart: String(billRow.period_start),
      periodEnd: String(billRow.period_end),
      billDate: billRow.bill_date ? String(billRow.bill_date) : null,
      totalCostEur: Number(billRow.total_cost_eur),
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

  const todayIso = new Date().toISOString().slice(0, 10);
  const objectionDeadline = addMonthsIso(String(check.received_on), 12);
  const daysLeft = diffDaysUtc(todayIso, objectionDeadline);
  const billDoc = (docs ?? []).find((d) => d.kind === "bill");
  const hasContract = (docs ?? []).some((d) => d.kind === "contract");
  const sentLetter = (letters ?? []).find((l) => l.sent_on !== null);
  const inactivityDelete = addMonthsIso(
    String(check.last_activity_at).slice(0, 10),
    12,
  );

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>
      <CaseDashboard
        caseId={id}
        status={String(check.status)}
        totalCostEur={Number(billRow.total_cost_eur)}
        savingsUpToEur={engine.savingsUpToEur}
        flaggedCount={engine.findings.length}
        objectionDeadline={objectionDeadline}
        daysLeft={daysLeft}
        keepDocuments={Boolean(check.keep_documents)}
        docsDeleteOn={billDoc?.delete_after ? String(billDoc.delete_after).slice(0, 10) : null}
        caseDeleteOn={inactivityDelete}
        hasContract={hasContract}
        lettersCount={(letters ?? []).length}
        letterSentOn={sentLetter?.sent_on ? String(sentLetter.sent_on) : null}
      />
    </section>
  );
}
