"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Bill, HeatingType } from "@/lib/schemas/bill";
import { ConfirmField } from "./confirm-field";

const HEATING_TYPES: HeatingType[] = [
  "gas",
  "oil",
  "district",
  "heat_pump",
  "electric",
  "other",
  "unknown",
];

interface ConfirmSummaryCardProps {
  bill: Omit<Bill, "items">;
  isDateFlagged: (val: string | null, key: string) => boolean;
  isAmountFlagged: (val: number | null, key?: string) => boolean;
  onPatch: (patch: Partial<Omit<Bill, "items">>) => void;
}

/** Editable bill totals and date summary card for Screen 4. */
export function ConfirmSummaryCard({
  bill,
  isDateFlagged,
  isAmountFlagged,
  onPatch,
}: ConfirmSummaryCardProps) {
  const t = useTranslations("confirm");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("sectionBill")}</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <ConfirmField
          label={t("periodStart")}
          flagged={isDateFlagged(bill.periodStart, "periodStart")}
        >
          <input
            type="date"
            required
            value={bill.periodStart}
            onChange={(e) => onPatch({ periodStart: e.target.value })}
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
          />
        </ConfirmField>

        <ConfirmField
          label={t("periodEnd")}
          flagged={isDateFlagged(bill.periodEnd, "periodEnd")}
        >
          <input
            type="date"
            required
            value={bill.periodEnd}
            onChange={(e) => onPatch({ periodEnd: e.target.value })}
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
          />
        </ConfirmField>

        <ConfirmField
          label={t("billDate")}
          flagged={isDateFlagged(bill.billDate, "billDate")}
        >
          <input
            type="date"
            value={bill.billDate ?? ""}
            onChange={(e) => onPatch({ billDate: e.target.value || null })}
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
          />
        </ConfirmField>

        <ConfirmField
          label={t("heatingType")}
          flagged={(bill.fieldConfidence.heatingType ?? 1) < 0.7}
        >
          <select
            value={bill.heatingType}
            onChange={(e) =>
              onPatch({ heatingType: e.target.value as HeatingType })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
          >
            {HEATING_TYPES.map((ht) => (
              <option key={ht} value={ht}>
                {t(`heatingTypes.${ht}`)}
              </option>
            ))}
          </select>
        </ConfirmField>

        <ConfirmField
          label={t("totalCost")}
          flagged={isAmountFlagged(bill.totalCostEur, "totalCostEur")}
        >
          <input
            type="number"
            step="0.01"
            required
            value={bill.totalCostEur}
            onChange={(e) =>
              onPatch({ totalCostEur: Number.parseFloat(e.target.value) || 0 })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums"
          />
        </ConfirmField>

        <ConfirmField
          label={t("advancesPaid")}
          flagged={isAmountFlagged(bill.advancesPaidEur, "advancesPaidEur")}
        >
          <input
            type="number"
            step="0.01"
            required
            value={bill.advancesPaidEur}
            onChange={(e) =>
              onPatch({ advancesPaidEur: Number.parseFloat(e.target.value) || 0 })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums"
          />
        </ConfirmField>

        <div className="sm:col-span-2">
          <ConfirmField
            label={t("balance")}
            flagged={isAmountFlagged(bill.balanceEur, "balanceEur")}
          >
            <input
              type="number"
              step="0.01"
              required
              value={bill.balanceEur}
              onChange={(e) =>
                onPatch({ balanceEur: Number.parseFloat(e.target.value) || 0 })
              }
              className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums"
            />
          </ConfirmField>
        </div>
      </CardContent>
    </Card>
  );
}
