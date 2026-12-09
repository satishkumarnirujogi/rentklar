"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ThumbsDown,
  ThumbsUp,
  XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { RuleBillItem } from "@/lib/rules/types";
import type { Finding, FindingStatus } from "@/lib/schemas/finding";

export interface StoredFinding extends Finding {
  id?: string;
}

interface ItemCardProps {
  item: RuleBillItem;
  itemIndex: number;
  findings: StoredFinding[];
  contractMissing?: boolean;
}

function StatusIcon({ status }: { status: FindingStatus }) {
  if (status === "likely_error") {
    return <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  if (status === "check") {
    return <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  return <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
}

/** One cost item card with status pill, one-line verdict, expandable explanation, and feedback. */
export function ItemCard({ item, itemIndex, findings, contractMissing }: ItemCardProps) {
  const tResult = useTranslations("result");
  const tRules = useTranslations("rules");
  const tCat = useTranslations("confirm.categories");
  const [expanded, setExpanded] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<boolean | null>(null);

  const primary =
    findings.find((f) => f.status === "likely_error") ?? findings[0] ?? null;
  const status: FindingStatus = contractMissing
    ? "likely_error"
    : primary
      ? primary.status
      : "fine";

  const statusText =
    status === "likely_error"
      ? tResult("statusLikelyError")
      : status === "check"
        ? tResult("statusCheck")
        : tResult("statusFine");

  function resolveValues(f: Finding): Record<string, string | number> {
    const out: Record<string, string | number> = { ...f.values };
    if (typeof out.category === "string") {
      out.category = tCat(out.category as Parameters<typeof tCat>[0]);
    }
    if (typeof out.what === "string") {
      out.what = tRules(`whatMap.${out.what}` as Parameters<typeof tRules>[0]);
    }
    return out;
  }

  const verdict = contractMissing && (!primary || primary.status !== "likely_error")
    ? tRules("contractMissing.summary")
    : primary
      ? tRules(`${primary.ruleId}.summary`, resolveValues(primary))
      : tRules("fine.summary");

  async function sendFeedback(helpful: boolean) {
    setFeedbackSent(helpful);
    if (!primary?.id) return;
    await fetch(`/api/findings/${primary.id}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ helpful }),
    }).catch(() => undefined);
  }

  return (
    <article
      id={`item-card-${itemIndex}`}
      className="flex flex-col gap-3 rounded-[12px] border border-[#E5E5E0] bg-white p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <h3 className="text-base font-semibold text-[#1A1A1A]">
            {item.nameEn}
          </h3>
          <span className="text-sm text-[#6B6B6B]">{item.nameDe}</span>
        </div>
        <span className="text-[18px] font-semibold tabular-nums text-[#1A1A1A]">
          {item.tenantShareEur.toFixed(2)} €
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant={status}>
          <StatusIcon status={status} />
          <span>{statusText}</span>
        </Badge>
      </div>

      <p className="text-base text-[#1A1A1A]">{verdict}</p>

      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 text-sm font-medium text-[#1F4FD8] hover:underline cursor-pointer"
        >
          <span>{expanded ? tResult("hideWhyLink") : tResult("whyLink")}</span>
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {primary?.id && (
          <div className="flex items-center gap-2 text-sm text-[#6B6B6B]">
            {feedbackSent !== null ? (
              <span>{tResult("helpfulSaved")}</span>
            ) : (
              <>
                <span>{tResult("helpfulPrompt")}</span>
                <button
                  type="button"
                  aria-label={tResult("helpfulYes")}
                  onClick={() => void sendFeedback(true)}
                  className="rounded-[6px] p-1 hover:text-[#1E8E5A] cursor-pointer"
                >
                  <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={tResult("helpfulNo")}
                  onClick={() => void sendFeedback(false)}
                  className="rounded-[6px] p-1 hover:text-[#C93B3B] cursor-pointer"
                >
                  <ThumbsDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {expanded && (
        <div className="flex flex-col gap-2 border-t border-[#E5E5E0] pt-3 text-sm text-[#6B6B6B]">
          {contractMissing && (
            <p className="text-[#1A1A1A]">{tRules("contractMissing.explanation")}</p>
          )}
          {findings.length === 0 && !contractMissing ? (
            <p>{tRules("fine.explanation")}</p>
          ) : (
            findings.map((f, idx) => (
              <div key={`${f.ruleId}-${idx}`} className="flex flex-col gap-1">
                <p className="text-[#1A1A1A]">
                  {tRules(`${f.ruleId}.explanation`, resolveValues(f))}
                </p>
                <span>{tResult("legalBasis", { ref: f.legalRef })}</span>
              </div>
            ))
          )}
        </div>
      )}
    </article>
  );
}
