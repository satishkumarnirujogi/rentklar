"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, FileText, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SavingsRing } from "@/components/viz/savings-ring";
import { cn } from "@/lib/utils";

interface CaseDashboardProps {
  caseId: string;
  status: string;
  totalCostEur: number;
  savingsUpToEur: number;
  flaggedCount: number;
  objectionDeadline: string;
  daysLeft: number;
  keepDocuments: boolean;
  docsDeleteOn: string | null;
  caseDeleteOn: string;
  hasContract: boolean;
  lettersCount: number;
  letterSentOn: string | null;
}

const TIMELINE_KEYS = ["checked", "letter_sent", "replied", "resolved"] as const;

/** Screen 9 saved case dashboard with status timeline, next step, deadlines, and retention controls. */
export function CaseDashboard(props: CaseDashboardProps) {
  const t = useTranslations("caseDashboard");
  const router = useRouter();
  const [keepDocs, setKeepDocs] = useState(props.keepDocuments);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const stageIndex =
    props.status === "resolved" ? 3 : props.status === "replied" ? 2 : props.status === "letter_sent" ? 1 : 0;

  async function toggleKeepDocs(next: boolean) {
    setKeepDocs(next);
    await fetch(`/api/cases/${props.caseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keepDocuments: next }),
    });
    router.refresh();
  }

  async function handleDeleteAll() {
    setBusy(true);
    try {
      const res = await fetch(`/api/cases/${props.caseId}`, { method: "DELETE" });
      if (res.ok) router.push("/");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader><CardTitle>{t("timelineTitle")}</CardTitle></CardHeader>
        <CardContent>
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TIMELINE_KEYS.map((key, idx) => {
              const reached = idx <= stageIndex;
              return (
                <li key={key} className="flex items-center gap-2">
                  <CheckCircle2 className={cn("h-5 w-5 shrink-0", reached ? "text-[#1E8E5A]" : "text-[#E5E5E0]")} aria-hidden="true" />
                  <span className={cn("text-sm font-medium", reached ? "text-[#1A1A1A]" : "text-[#6B6B6B]")}>{t(`stages.${key}`)}</span>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader><CardTitle>{t("summaryTitle")}</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <SavingsRing
              savingsUpToEur={props.savingsUpToEur}
              totalCostEur={props.totalCostEur}
              centerHeading={t("flaggedIssues", { count: props.flaggedCount })}
              subLabel={t("totalLabel", { total: props.totalCostEur.toFixed(2) })}
              size={150}
            />
            <Link href={`/check/${props.caseId}/result`} className="text-base font-medium text-[#1F4FD8] hover:underline">
              {t("viewFullResult")}
            </Link>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-6">
          <Card>
            <CardHeader><CardTitle>{t("nextStepTitle")}</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-base text-[#6B6B6B]">
                {props.letterSentOn ? t("nextStepSent", { date: props.letterSentOn }) : t("nextStepPrepare")}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/case/${props.caseId}/letters`}
                  className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-5 py-2.5 text-base font-medium text-white hover:bg-[#183FA8] fade-transition"
                >
                  {t("openLettersCta")}
                </Link>
                <Link
                  href={`/case/${props.caseId}/contract`}
                  className="inline-flex h-11 items-center justify-center rounded-[8px] border border-[#E5E5E0] bg-white px-4 py-2.5 text-base font-medium text-[#1A1A1A] hover:bg-[#FAFAF7] fade-transition"
                >
                  {props.hasContract ? t("viewContractCta") : t("addContractCta")}
                </Link>
                <Link
                  href={`/case/${props.caseId}/outcome`}
                  className="inline-flex h-11 items-center justify-center rounded-[8px] border border-[#E5E5E0] bg-white px-4 py-2.5 text-base font-medium text-[#1A1A1A] hover:bg-[#FAFAF7] fade-transition"
                >
                  {t("recordOutcomeCta")}
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />
                <span>{t("deadlinesTitle")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <p className="text-base font-semibold text-[#1A1A1A] tabular-nums">
                {props.daysLeft > 0 ? t("daysLeft", { days: props.daysLeft }) : t("deadlinePassed")}
              </p>
              <p className="text-sm text-[#6B6B6B] tabular-nums">{t("deadlineDate", { date: props.objectionDeadline })}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />
            <span>{t("documentsTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[#6B6B6B]">
            <span>{t("docsSummary", { letters: props.lettersCount })}</span>
            <span>{keepDocs || !props.docsDeleteOn ? t("docsKeptWithCase") : t("docsDeleteDate", { date: props.docsDeleteOn })}</span>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
            <input type="checkbox" checked={keepDocs} onChange={(e) => void toggleKeepDocs(e.target.checked)} className="h-4 w-4 accent-[#1F4FD8]" />
            <span>{t("keepDocsToggle")}</span>
          </label>
          <p className="text-sm text-[#6B6B6B]">{t("caseDeleteDate", { date: props.caseDeleteOn })}</p>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E0] pt-4">
            {confirmDelete ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-[#C93B3B]">{t("deleteConfirmText")}</span>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirmDelete(false)}>{t("cancel")}</Button>
                <button type="button" disabled={busy} onClick={() => void handleDeleteAll()} className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[#C93B3B] px-4 text-base font-medium text-white hover:opacity-90 cursor-pointer">
                  {t("confirmDelete")}
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C93B3B] hover:underline cursor-pointer">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t("deleteEverything")}</span>
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
