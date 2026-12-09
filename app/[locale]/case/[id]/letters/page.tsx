import { getTranslations, setRequestLocale } from "next-intl/server";
import { LetterBuilder } from "@/components/case/letter-builder";
import { Stepper } from "@/components/check/stepper";
import { Link, redirect } from "@/i18n/navigation";
import { requireCaseOwner } from "@/lib/auth/case-owner";
import type { Finding, FindingStatus, RuleId } from "@/lib/schemas/finding";
import { createAdminClient } from "@/lib/supabase/admin";

interface LettersPageProps {
  params: Promise<{ locale: string; id: string }>;
}

function addDaysIso(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export default async function LettersPage({ params }: LettersPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  try {
    await requireCaseOwner(id);
  } catch {
    redirect({ href: "/", locale });
    return null;
  }

  const t = await getTranslations("letters");
  const admin = createAdminClient();
  const [{ data: check }, { data: bill }, { data: itemRows }, { data: findingRows }, { data: letters }] =
    await Promise.all([
      admin.from("checks").select("received_on").eq("id", id).maybeSingle(),
      admin.from("bills").select("period_start, period_end, bill_date").eq("check_id", id).maybeSingle(),
      admin.from("bill_items").select("item_index, name_de, name_en, tenant_share_eur").eq("check_id", id).order("item_index", { ascending: true }),
      admin.from("findings").select("*").eq("check_id", id),
      admin.from("letters").select("id, sent_on").eq("check_id", id).order("created_at", { ascending: false }).limit(1),
    ]);

  if (!check || !bill) {
    redirect({ href: `/case/${id}`, locale });
    return null;
  }

  const findings: Finding[] = (findingRows ?? []).map((row) => ({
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

  const items = (itemRows ?? []).map((row) => ({
    index: Number(row.item_index),
    nameDe: String(row.name_de),
    nameEn: String(row.name_en || row.name_de),
    amountEur: Number(row.tenant_share_eur),
  }));

  const today = new Date().toISOString().slice(0, 10);
  const replyBy = addDaysIso(today, 14);
  const latestLetter = letters?.[0];

  return (
    <section className="flex flex-col gap-6">
      <Stepper current="letter" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>
        <Link href={`/case/${id}`} className="text-sm font-medium text-[#1F4FD8] hover:underline">
          {t("backToCase")}
        </Link>
      </div>
      <LetterBuilder
        caseId={id}
        bill={{
          periodStart: String(bill.period_start),
          periodEnd: String(bill.period_end),
          billDate: bill.bill_date ? String(bill.bill_date) : String(check.received_on),
          receivedOn: String(check.received_on),
        }}
        findings={findings}
        items={items}
        defaultToday={today}
        defaultReplyBy={replyBy}
        latestLetterId={latestLetter ? String(latestLetter.id) : null}
        latestSentOn={latestLetter?.sent_on ? String(latestLetter.sent_on) : null}
      />
    </section>
  );
}
