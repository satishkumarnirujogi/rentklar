"use client";

import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface UploadFactsCardProps {
  flatSizeM2: string;
  monthlyAdvanceEur: string;
  receivedOn: string;
  moveInOn: string;
  canSubmit: boolean;
  submitting: boolean;
  submitError: string | null;
  onFlatSizeChange: (val: string) => void;
  onMonthlyAdvanceChange: (val: string) => void;
  onReceivedOnChange: (val: string) => void;
  onMoveInOnChange: (val: string) => void;
}

/** Right-column 4-field form on Screen 2 (flat size, advance, received date, move-in). */
export function UploadFactsCard({
  flatSizeM2,
  monthlyAdvanceEur,
  receivedOn,
  moveInOn,
  canSubmit,
  submitting,
  submitError,
  onFlatSizeChange,
  onMonthlyAdvanceChange,
  onReceivedOnChange,
  onMoveInOnChange,
}: UploadFactsCardProps) {
  const t = useTranslations("upload");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("factsTitle")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
          <span>
            {t("flatSizeLabel")}{" "}
            <span className="font-normal text-[#6B6B6B]">
              ({t("monthlyAdvanceOptional")})
            </span>
          </span>
          <input
            type="number"
            step="0.1"
            min="1"
            value={flatSizeM2}
            onChange={(e) => onFlatSizeChange(e.target.value)}
            placeholder={t("flatSizePlaceholder")}
            className="h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums text-[#1A1A1A] focus:border-[#1F4FD8] focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
          <span>
            {t("monthlyAdvanceLabel")}{" "}
            <span className="font-normal text-[#6B6B6B]">
              ({t("monthlyAdvanceOptional")})
            </span>
          </span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={monthlyAdvanceEur}
            onChange={(e) => onMonthlyAdvanceChange(e.target.value)}
            placeholder={t("monthlyAdvancePlaceholder")}
            className="h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums text-[#1A1A1A] focus:border-[#1F4FD8] focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
          <span>{t("receivedOnLabel")}</span>
          <input
            type="date"
            required
            value={receivedOn}
            onChange={(e) => onReceivedOnChange(e.target.value)}
            className="h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base text-[#1A1A1A] focus:border-[#1F4FD8] focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
          <span>
            {t("moveInOnLabel")}{" "}
            <span className="font-normal text-[#6B6B6B]">
              ({t("moveInOnOptional")})
            </span>
          </span>
          <input
            type="date"
            value={moveInOn}
            onChange={(e) => onMoveInOnChange(e.target.value)}
            className="h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base text-[#1A1A1A] focus:border-[#1F4FD8] focus:outline-none"
          />
        </label>

        {submitError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] px-3 py-2 text-sm text-[#C93B3B]"
          >
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="pt-2">
          <Button type="submit" disabled={!canSubmit} className="w-full">
            {submitting ? t("submitting") : t("submit")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
