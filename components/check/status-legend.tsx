"use client";

import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";

/** Explains what Likely error, Worth checking, and Fine mean on the Result page. */
export function StatusLegend() {
  const t = useTranslations("result");

  const items = [
    {
      variant: "likely_error" as const,
      icon: <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
      label: t("statusLikelyError"),
      desc: t("legendErrorDesc"),
    },
    {
      variant: "check" as const,
      icon: <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />,
      label: t("statusCheck"),
      desc: t("legendCheckDesc"),
    },
    {
      variant: "fine" as const,
      icon: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
      label: t("statusFine"),
      desc: t("legendFineDesc"),
    },
  ];

  return (
    <div className="rounded-[12px] border border-[#E5E5E0] bg-white p-5">
      <h2 className="mb-3 text-sm font-semibold text-[#1A1A1A]">
        {t("legendTitle")}
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {items.map((item) => (
          <div key={item.variant} className="flex flex-col items-start gap-1.5">
            <Badge variant={item.variant}>
              {item.icon}
              <span>{item.label}</span>
            </Badge>
            <p className="text-sm text-[#6B6B6B]">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
