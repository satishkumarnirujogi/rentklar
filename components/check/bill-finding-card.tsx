"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { StoredFinding } from "./item-card";

/** Displays a bill-level finding (e.g. R1 late delivery, R2 period, R4 math, R5/R7 heating). */
export function BillFindingCard({ finding }: { finding: StoredFinding }) {
  const tResult = useTranslations("result");
  const tRules = useTranslations("rules");
  const [expanded, setExpanded] = useState(false);

  const values: Record<string, string | number> = { ...finding.values };
  if (typeof values.what === "string") {
    values.what = tRules(`whatMap.${values.what}` as Parameters<typeof tRules>[0]);
  }

  const isError = finding.status === "likely_error";

  return (
    <div className="flex flex-col gap-2 rounded-[12px] border border-[#E5E5E0] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant={finding.status}>
          {isError ? (
            <XCircle className="h-4 w-4" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {isError ? tResult("statusLikelyError") : tResult("statusCheck")}
          </span>
        </Badge>
        {finding.amountAtRiskEur > 0 && (
          <span className="text-base font-semibold tabular-nums text-[#1A1A1A]">
            {finding.amountAtRiskEur.toFixed(2)} €
          </span>
        )}
      </div>

      <p className="text-base font-medium text-[#1A1A1A]">
        {tRules(`${finding.ruleId}.summary`, values)}
      </p>

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex w-fit items-center gap-1 text-sm font-medium text-[#1F4FD8] hover:underline cursor-pointer"
      >
        <span>{expanded ? tResult("hideWhyLink") : tResult("whyLink")}</span>
        {expanded ? (
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div className="flex flex-col gap-1 border-t border-[#E5E5E0] pt-3 text-sm text-[#6B6B6B]">
          <p className="text-[#1A1A1A]">
            {tRules(`${finding.ruleId}.explanation`, values)}
          </p>
          <span>{tResult("legalBasis", { ref: finding.legalRef })}</span>
        </div>
      )}
    </div>
  );
}
