"use client";

import { useState } from "react";
import { AlertTriangle, BookmarkCheck, CheckCircle2, FileDown, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CostBarStack, type CostBarSegment } from "@/components/viz/cost-bar-stack";
import { SavingsRing } from "@/components/viz/savings-ring";
import { TimelineStrip } from "@/components/viz/timeline-strip";
import type { RuleBillItem } from "@/lib/rules/types";
import type { FindingStatus } from "@/lib/schemas/finding";
import { createClient } from "@/lib/supabase/client";
import { BillFindingCard } from "./bill-finding-card";
import { ItemCard, type StoredFinding } from "./item-card";
import { ResultSidebar } from "./result-sidebar";
import { SaveCaseModal } from "./save-case-modal";
import { StatusLegend } from "./status-legend";

interface ResultViewProps {
  checkId: string;
  isGuest: boolean;
  periodStart: string;
  periodEnd: string;
  receivedOn: string;
  todayIso: string;
  objectionDeadline: string;
  daysLeft: number;
  totalCostEur: number;
  savingsUpToEur: number;
  perM2Month: number | null;
  items: RuleBillItem[];
  findings: StoredFinding[];
  contractMissingIndices?: number[];
}

const STATUS_RANK: Record<FindingStatus, number> = { likely_error: 0, check: 1, fine: 2 };

/** Screen 5 instant visual report with separate Save my case and Get the letter actions. */
export function ResultView(props: ResultViewProps) {
  const t = useTranslations("result");
  const [modalOpen, setModalOpen] = useState(false);
  const [savedNow, setSavedNow] = useState(!props.isGuest);
  const [savingDirect, setSavingDirect] = useState(false);

  const isClean = props.findings.length === 0 && props.savingsUpToEur <= 0;
  const missingSet = new Set(props.contractMissingIndices ?? []);
  const itemsWithFindings = props.items.map((item, idx) => {
    const related = props.findings.filter((f) => f.itemsAffected.includes(idx));
    const contractMissing = missingSet.has(idx);
    const status: FindingStatus = contractMissing
      ? "likely_error"
      : related.find((f) => f.status === "likely_error")?.status ?? related[0]?.status ?? "fine";
    return { item, idx, related, status, contractMissing };
  });

  const sortedItems = [...itemsWithFindings].sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]);
  const billLevelFindings = props.findings.filter((f) => f.itemsAffected.length === 0 || f.ruleId === "R7");
  const segments: CostBarSegment[] = itemsWithFindings.map((e) => ({
    itemIndex: e.idx,
    nameEn: e.item.nameEn,
    amountEur: e.item.tenantShareEur,
    status: e.status,
  }));

  const scrollToItem = (idx: number) =>
    document.getElementById(`item-card-${idx}`)?.scrollIntoView({ behavior: "smooth", block: "center" });

  async function handleSaveClick() {
    if (savedNow || savingDirect) return;
    setSavingDirect(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        const res = await fetch(`/api/checks/${props.checkId}/save`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ remindersEnabled: true, consentStore: true, keepDocuments: false }),
        });
        if (res.ok) {
          setSavedNow(true);
          return;
        }
      }
    } catch {
      // Fall through to modal
    } finally {
      setSavingDirect(false);
    }
    setModalOpen(true);
  }

  const pdfHref = `/api/checks/${props.checkId}/result-pdf`;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 rounded-[12px] border border-[#E5E5E0] bg-white p-6 lg:grid-cols-12 lg:items-center">
        <div className="flex flex-col items-center lg:col-span-4">
          <SavingsRing
            savingsUpToEur={props.savingsUpToEur}
            totalCostEur={props.totalCostEur}
            centerHeading={props.savingsUpToEur > 0 ? t("ringUpTo") : t("ringClean")}
            subLabel={t("ringTotalLabel", { total: props.totalCostEur.toFixed(2) })}
          />
        </div>
        <div className="flex flex-col gap-5 lg:col-span-8">
          <div>
            <Badge variant={isClean ? "fine" : "check"}>
              {isClean ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
              <span>{isClean ? t("verdictClean") : t("verdictIssues", { count: props.findings.length })}</span>
            </Badge>
          </div>
          <TimelineStrip
            title={t("timelineTitle")}
            periodEnd={props.periodEnd}
            receivedOn={props.receivedOn}
            todayIso={props.todayIso}
            deadline={props.objectionDeadline}
            daysLeftLabel={props.daysLeft > 0 ? t("daysLeft", { days: props.daysLeft }) : t("deadlinePassed")}
            labels={{ periodEnd: t("periodEndLabel"), received: t("receivedLabel"), today: t("todayLabel"), deadline: t("deadlineLabel") }}
          />
        </div>
      </div>

      <CostBarStack segments={segments} title={t("costStackTitle", { total: props.totalCostEur.toFixed(2) })} hint={t("costStackHint")} onSelectItem={scrollToItem} />
      <StatusLegend />

      {billLevelFindings.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="text-[18px] font-semibold text-[#1A1A1A]">{t("billChecksTitle")}</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {billLevelFindings.map((finding, i) => (
              <BillFindingCard key={`${finding.ruleId}-${i}`} finding={finding} />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <h2 className="text-[18px] font-semibold text-[#1A1A1A]">{t("itemsTitle")}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sortedItems.map((entry) => (
              <ItemCard key={entry.idx} item={entry.item} itemIndex={entry.idx} findings={entry.related} contractMissing={entry.contractMissing} />
            ))}
          </div>
        </div>
        <ResultSidebar perM2Month={props.perM2Month} />
      </div>

      {savedNow ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#1E8E5A]/40 bg-[#EDF7F2] px-5 py-4 text-sm text-[#1E8E5A]">
          <span className="flex items-center gap-2 font-medium">
            <BookmarkCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t("savedToast")}</span>
          </span>
          <Link href={`/case/${props.checkId}`} className="font-semibold text-[#1F4FD8] hover:underline">
            {t("openDashboard")}
          </Link>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E5E5E0] bg-white px-5 py-4 text-sm text-[#6B6B6B]">
          {t("guestBanner")}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <a href={pdfHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] border border-[#E5E5E0] bg-white px-5 py-2.5 text-base font-medium text-[#1A1A1A] hover:bg-[#FAFAF7] fade-transition">
            <FileDown className="h-5 w-5" aria-hidden="true" />
            <span>{t("downloadPdf")}</span>
          </a>
          <Link href={`/check/${props.checkId}/confirm`} className="text-base font-medium text-[#6B6B6B] hover:text-[#1A1A1A]">
            {t("editConfirmed")}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!savedNow && (
            <Button type="button" variant="secondary" disabled={savingDirect} onClick={() => void handleSaveClick()}>
              {savingDirect ? t("savingCase") : t("saveCta")}
            </Button>
          )}
          {savedNow ? (
            <Link href={`/case/${props.checkId}/letters`} className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-[#1F4FD8] px-5 py-2.5 text-base font-medium text-white hover:bg-[#183FA8] fade-transition">
              <FileText className="h-5 w-5" aria-hidden="true" />
              <span>{t("getLetterCta")}</span>
            </Link>
          ) : (
            <Button type="button" onClick={() => void handleSaveClick()}>
              <FileText className="h-5 w-5" aria-hidden="true" />
              <span>{t("getLetterCta")}</span>
            </Button>
          )}
        </div>
      </div>

      <SaveCaseModal checkId={props.checkId} open={modalOpen} onClose={() => setModalOpen(false)} onSavedImmediately={() => setSavedNow(true)} />
    </div>
  );
}
