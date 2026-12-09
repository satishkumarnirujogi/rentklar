"use client";

import { useTranslations } from "next-intl";
import { BenchmarkGauge } from "@/components/viz/benchmark-gauge";
import { OVERALL_BENCHMARK_RANGE } from "@/lib/rules/benchmarks";

/** Right-rail benchmark gauge and check limitations card for Screen 5. */
export function ResultSidebar({ perM2Month }: { perM2Month: number | null }) {
  const t = useTranslations("result");

  return (
    <aside className="flex flex-col gap-4 lg:col-span-4">
      {perM2Month !== null ? (
        <BenchmarkGauge
          title={t("gaugeTitle")}
          youLabel={t("gaugeYou", { value: perM2Month.toFixed(2) })}
          typicalLabel={t("gaugeTypical", {
            low: OVERALL_BENCHMARK_RANGE.lowEurPerM2Month.toFixed(2),
            high: OVERALL_BENCHMARK_RANGE.highEurPerM2Month.toFixed(2),
            avg: OVERALL_BENCHMARK_RANGE.averageEurPerM2Month.toFixed(2),
          })}
          perM2Month={perM2Month}
        />
      ) : (
        <div className="flex flex-col gap-2 rounded-[12px] border border-[#E5E5E0] bg-white p-6">
          <h2 className="text-[18px] font-semibold text-[#1A1A1A]">{t("gaugeTitle")}</h2>
          <p className="text-sm text-[#6B6B6B]">{t("gaugeMissingFlatSize")}</p>
        </div>
      )}

      <div className="flex flex-col gap-2 rounded-[12px] border border-[#E5E5E0] bg-white p-6">
        <h2 className="text-[18px] font-semibold text-[#1A1A1A]">{t("limitsTitle")}</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6B6B6B]">
          <li>{t("limit1")}</li>
          <li>{t("limit2")}</li>
          <li>{t("limit3")}</li>
        </ul>
      </div>
    </aside>
  );
}
