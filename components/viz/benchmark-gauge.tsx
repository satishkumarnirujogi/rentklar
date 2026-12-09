"use client";

import { OVERALL_BENCHMARK_RANGE } from "@/lib/rules/benchmarks";

interface BenchmarkGaugeProps {
  title: string;
  youLabel: string;
  typicalLabel: string;
  perM2Month: number;
}

/** Custom SVG range bar comparing tenant cost per m²/month against German typical values. */
export function BenchmarkGauge({
  title,
  youLabel,
  typicalLabel,
  perM2Month,
}: BenchmarkGaugeProps) {
  const maxScale = 5.5;
  const toX = (val: number) =>
    20 + (Math.min(maxScale, Math.max(0, val)) / maxScale) * 280;

  const lowX = toX(OVERALL_BENCHMARK_RANGE.lowEurPerM2Month);
  const highX = toX(OVERALL_BENCHMARK_RANGE.highEurPerM2Month);
  const userX = toX(perM2Month);
  const isHigh = perM2Month > OVERALL_BENCHMARK_RANGE.highEurPerM2Month;

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E5E0] bg-white p-6">
      <h2 className="text-[18px] font-semibold text-[#1A1A1A]">{title}</h2>
      <p className="text-base font-medium text-[#1A1A1A] tabular-nums">{youLabel}</p>

      <svg viewBox="0 0 320 62" className="w-full" role="img" aria-label={title}>
        <rect x="20" y="24" width="280" height="10" rx="5" fill="#E5E5E0" />
        <rect
          x={lowX}
          y="24"
          width={Math.max(8, highX - lowX)}
          height="10"
          rx="5"
          fill="#1E8E5A"
          opacity="0.35"
        />
        <circle
          cx={userX}
          cy="29"
          r="8"
          fill={isHigh ? "#C98A00" : "#1F4FD8"}
        />
        <text x="20" y="54" fill="#6B6B6B" fontSize="11">
          0 €
        </text>
        <text x="280" y="54" fill="#6B6B6B" fontSize="11">
          5.50 €
        </text>
      </svg>

      <p className="text-sm text-[#6B6B6B]">{typicalLabel}</p>
    </div>
  );
}
