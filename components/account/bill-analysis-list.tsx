"use client";

import { AlertTriangle, CheckCircle2, Download, FileText, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { AccountCheckSummary } from "@/lib/account/types";

interface BillAnalysisListProps {
  checks: AccountCheckSummary[];
}

function formatEur(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "0.00 €";
  return `${value.toFixed(2)} €`;
}

/** Renders the user's bill analyses list, or an empty state when no bills have been checked. */
export function BillAnalysisList({ checks }: BillAnalysisListProps) {
  const t = useTranslations("account");

  if (checks.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E5E0] bg-[#FAFAF7]">
            <FileText className="h-5 w-5 text-[#6B6B6B]" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-[#1A1A1A]">{t("noBillsTitle")}</h2>
            <p className="max-w-md text-sm text-[#6B6B6B]">{t("noBillsBody")}</p>
          </div>
          <Link
            href="/check/upload"
            className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-5 text-sm font-medium text-white hover:bg-[#183FA8] fade-transition"
          >
            {t("checkNewBill")}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#6B6B6B]">
          {t("analysisCount", { count: checks.length })}
        </p>
        <Link
          href="/check/upload"
          className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-4 text-sm font-medium text-white hover:bg-[#183FA8] fade-transition"
        >
          {t("checkNewBill")}
        </Link>
      </div>

      {checks.map((item) => {
        const isCompleted = item.status === "checked" || item.status === "confirmed";
        const badgeVariant = !isCompleted
          ? "neutral"
          : item.likelyErrorCount > 0
            ? "likely_error"
            : item.checkCount > 0
              ? "check"
              : "fine";
        const badgeLabel = !isCompleted
          ? t("statusInProgress")
          : item.likelyErrorCount > 0
            ? t("statusLikelyError", { count: item.likelyErrorCount })
            : item.checkCount > 0
              ? t("statusWorthChecking", { count: item.checkCount })
              : t("statusAllFine");

        const periodText =
          item.periodStart && item.periodEnd
            ? `${item.periodStart} to ${item.periodEnd}`
            : t("periodPending");

        const primaryHref = isCompleted
          ? `/check/${item.id}/result`
          : item.status === "extracted"
            ? `/check/${item.id}/confirm`
            : `/check/${item.id}/reading`;

        return (
          <Card key={item.id}>
            <CardContent className="flex flex-col gap-4 pt-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-[#1A1A1A]">{periodText}</h3>
                    <Badge variant={badgeVariant}>
                      {badgeVariant === "fine" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : badgeVariant !== "neutral" ? (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : null}
                      <span>{badgeLabel}</span>
                    </Badge>
                  </div>
                  <p className="text-sm text-[#6B6B6B]">
                    {t("checkedMeta", {
                      checkedOn: item.createdAt.slice(0, 10),
                      receivedOn: item.receivedOn,
                    })}
                  </p>
                </div>

                {item.potentialSavingEur > 0 && (
                  <div className="rounded-[8px] border border-[#C93B3B]/25 bg-[#FDEEEE] px-3 py-1.5 text-right">
                    <p className="text-xs font-medium text-[#C93B3B]">{t("savingsFlagged")}</p>
                    <p className="text-base font-semibold tabular-nums text-[#C93B3B]">
                      {formatEur(item.potentialSavingEur)}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7] p-3 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-[#6B6B6B]">{t("totalBillLabel")}</p>
                  <p className="text-sm font-semibold tabular-nums text-[#1A1A1A]">
                    {item.totalCostEur !== null ? formatEur(item.totalCostEur) : "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B6B6B]">{t("balanceLabel")}</p>
                  <p className="text-sm font-semibold tabular-nums text-[#1A1A1A]">
                    {item.balanceEur !== null ? formatEur(item.balanceEur) : "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B6B6B]">{t("findingsLabel")}</p>
                  <p className="text-sm font-semibold tabular-nums text-[#1A1A1A]">
                    {item.likelyErrorCount + item.checkCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B6B6B]">{t("lettersLabel")}</p>
                  <p className="text-sm font-semibold tabular-nums text-[#1A1A1A]">
                    {item.letterCount}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={primaryHref}
                  className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-4 text-sm font-medium text-white hover:bg-[#183FA8] fade-transition"
                >
                  {isCompleted ? t("viewReport") : t("continueCheck")}
                </Link>
                {isCompleted && (
                  <>
                    <Link
                      href={`/case/${item.id}`}
                      className="inline-flex h-10 items-center justify-center rounded-[8px] border border-[#E5E5E0] bg-white px-4 text-sm font-medium text-[#1A1A1A] hover:bg-[#FAFAF7] fade-transition"
                    >
                      {t("openCase")}
                    </Link>
                    <Link
                      href={`/case/${item.id}/letters`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-[#E5E5E0] bg-white px-4 text-sm font-medium text-[#1A1A1A] hover:bg-[#FAFAF7] fade-transition"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      <span>{t("getLetter")}</span>
                    </Link>
                    <a
                      href={`/api/checks/${item.id}/result-pdf`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-[#E5E5E0] bg-white px-4 text-sm font-medium text-[#1A1A1A] hover:bg-[#FAFAF7] fade-transition"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>{t("downloadPdf")}</span>
                    </a>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
