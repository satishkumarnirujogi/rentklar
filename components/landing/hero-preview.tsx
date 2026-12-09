"use client";

import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { SavingsRing } from "@/components/viz/savings-ring";

/** Hero right-half illustrative result preview (savings ring + green, amber, red item cards). */
export function HeroPreview() {
  const t = useTranslations("landing");

  const cards = [
    {
      title: t("exampleItem1Title"),
      sub: t("exampleItem1Sub"),
      status: t("exampleItem1Status"),
      amount: t("exampleItem1Amount"),
      variant: "likely_error" as const,
      icon: <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      title: t("exampleItem2Title"),
      sub: t("exampleItem2Sub"),
      status: t("exampleItem2Status"),
      amount: t("exampleItem2Amount"),
      variant: "check" as const,
      icon: <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      title: t("exampleItem3Title"),
      sub: t("exampleItem3Sub"),
      status: t("exampleItem3Status"),
      amount: t("exampleItem3Amount"),
      variant: "fine" as const,
      icon: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
  ];

  return (
    <div className="flex flex-col gap-4 rounded-[12px] border border-[#E5E5E0] bg-white p-6">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#6B6B6B]">
          {t("exampleLabel")}
        </span>
        <Badge variant="check">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <span>{t("exampleVerdict")}</span>
        </Badge>
      </div>

      <SavingsRing
        savingsUpToEur={214}
        totalCostEur={2160}
        centerHeading={t("exampleSavings")}
        subLabel=""
        size={150}
      />

      <div className="flex flex-col gap-3">
        {cards.map((card) => (
          <div
            key={card.title}
            className="flex items-center justify-between gap-3 rounded-[10px] border border-[#E5E5E0] bg-[#FAFAF7] px-3.5 py-2.5"
          >
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-[#1A1A1A]">
                {card.title}
              </span>
              <span className="text-sm text-[#6B6B6B]">{card.sub}</span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-sm font-semibold tabular-nums text-[#1A1A1A]">
                {card.amount}
              </span>
              <Badge variant={card.variant}>
                {card.icon}
                <span>{card.status}</span>
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
