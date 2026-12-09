import { CheckCircle2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Stepper } from "@/components/check/stepper";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { hasCheckAccess } from "@/lib/auth/check-cookie";
import { createAdminClient } from "@/lib/supabase/admin";

interface ResultPlaceholderPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export default async function ResultPlaceholderPage({
  params,
}: ResultPlaceholderPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("resultPlaceholder");
  const allowed = await hasCheckAccess(id);

  let summary: {
    periodStart: string;
    periodEnd: string;
    totalCostEur: number;
    advancesPaidEur: number;
    balanceEur: number;
    itemsCount: number;
  } | null = null;

  if (allowed) {
    const admin = createAdminClient();
    const [{ data: bill }, { count }] = await Promise.all([
      admin
        .from("bills")
        .select("period_start, period_end, total_cost_eur, advances_eur, balance_eur")
        .eq("check_id", id)
        .maybeSingle(),
      admin
        .from("bill_items")
        .select("id", { count: "exact", head: true })
        .eq("check_id", id),
    ]);

    if (bill) {
      summary = {
        periodStart: String(bill.period_start),
        periodEnd: String(bill.period_end),
        totalCostEur: Number(bill.total_cost_eur),
        advancesPaidEur: Number(bill.advances_eur),
        balanceEur: Number(bill.balance_eur),
        itemsCount: count ?? 0,
      };
    }
  }

  return (
    <section className="mx-auto flex max-w-[720px] flex-col gap-6">
      <Stepper current="result" />

      <Card>
        <CardHeader>
          <div className="pb-2">
            <Badge variant="fine">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t("badge")}</span>
            </Badge>
          </div>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <p className="text-base text-[#6B6B6B]">{t("body")}</p>

          {summary && (
            <dl className="grid grid-cols-1 gap-3 rounded-[12px] border border-[#E5E5E0] bg-[#FAFAF7] p-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-[#6B6B6B]">{t("periodLabel")}</dt>
                <dd className="text-base font-medium text-[#1A1A1A] tabular-nums">
                  {summary.periodStart} – {summary.periodEnd}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#6B6B6B]">{t("itemsCountLabel")}</dt>
                <dd className="text-base font-medium text-[#1A1A1A] tabular-nums">
                  {summary.itemsCount}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#6B6B6B]">{t("totalLabel")}</dt>
                <dd className="text-base font-medium text-[#1A1A1A] tabular-nums">
                  {summary.totalCostEur.toFixed(2)} €
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#6B6B6B]">{t("advancesLabel")}</dt>
                <dd className="text-base font-medium text-[#1A1A1A] tabular-nums">
                  {summary.advancesPaidEur.toFixed(2)} €
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#6B6B6B]">{t("balanceLabel")}</dt>
                <dd className="text-base font-medium text-[#1A1A1A] tabular-nums">
                  {summary.balanceEur.toFixed(2)} €
                </dd>
              </div>
            </dl>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/check/${id}/confirm`}
              className="text-base font-medium text-[#6B6B6B] hover:text-[#1A1A1A]"
            >
              {t("editAgain")}
            </Link>
            <Link
              href="/check/upload"
              className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-5 py-2.5 text-base font-medium text-white hover:bg-[#183FA8] fade-transition"
            >
              {t("newCheck")}
            </Link>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
