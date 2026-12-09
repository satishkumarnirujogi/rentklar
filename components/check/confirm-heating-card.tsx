"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Bill } from "@/lib/schemas/bill";

interface ConfirmHeatingCardProps {
  heating: Bill["heating"];
  onChange: (next: Bill["heating"]) => void;
}

/** Editable heating split and CO2 disclosure card for Screen 4. */
export function ConfirmHeatingCard({
  heating,
  onChange,
}: ConfirmHeatingCardProps) {
  const t = useTranslations("confirm");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("heatingSection")}</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("heatingTotal")}</span>
          <input
            type="number"
            step="0.01"
            value={heating.totalEur ?? ""}
            onChange={(e) =>
              onChange({
                ...heating,
                totalEur:
                  e.target.value === ""
                    ? null
                    : Number.parseFloat(e.target.value) || 0,
              })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums text-[#1A1A1A]"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("consumptionPct")}</span>
          <input
            type="number"
            step="1"
            value={heating.consumptionSharePct ?? ""}
            onChange={(e) =>
              onChange({
                ...heating,
                consumptionSharePct:
                  e.target.value === ""
                    ? null
                    : Number.parseFloat(e.target.value) || 0,
              })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums text-[#1A1A1A]"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("areaPct")}</span>
          <input
            type="number"
            step="1"
            value={heating.areaSharePct ?? ""}
            onChange={(e) =>
              onChange({
                ...heating,
                areaSharePct:
                  e.target.value === ""
                    ? null
                    : Number.parseFloat(e.target.value) || 0,
              })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums text-[#1A1A1A]"
          />
        </label>

        <label className="sm:col-span-3 inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
          <input
            type="checkbox"
            checked={heating.co2InfoPresent}
            onChange={(e) =>
              onChange({
                ...heating,
                co2InfoPresent: e.target.checked,
              })
            }
            className="h-4 w-4 accent-[#1F4FD8]"
          />
          <span>{t("co2Present")}</span>
        </label>
      </CardContent>
    </Card>
  );
}
