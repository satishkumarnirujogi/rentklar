"use client";

import { Cell, Pie, PieChart } from "recharts";

interface SavingsRingProps {
  savingsUpToEur: number;
  totalCostEur: number;
  centerHeading: string;
  subLabel: string;
  size?: number;
}

/** Donut ring showing flagged potential overcharge against total bill amount. */
export function SavingsRing({
  savingsUpToEur,
  totalCostEur,
  centerHeading,
  subLabel,
  size = 180,
}: SavingsRingProps) {
  const safeTotal = Math.max(1, totalCostEur);
  const flagged = Math.min(safeTotal, Math.max(0, savingsUpToEur));
  const rest = Math.max(0, safeTotal - flagged);
  const isClean = flagged <= 0;

  const data = isClean
    ? [{ name: "clean", value: safeTotal, color: "#1E8E5A" }]
    : [
        { name: "flagged", value: flagged, color: "#C93B3B" },
        { name: "rest", value: rest > 0 ? rest : 0.01, color: "#E5E5E0" },
      ];

  const innerR = Math.round(size * 0.36);
  const outerR = Math.round(size * 0.46);

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <PieChart width={size} height={size}>
          <Pie
            data={data}
            dataKey="value"
            cx="50%"
            cy="50%"
            startAngle={90}
            endAngle={-270}
            innerRadius={innerR}
            outerRadius={outerR}
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4">
          <span
            className={`text-[24px] font-semibold tabular-nums leading-tight ${
              isClean ? "text-[#1E8E5A]" : "text-[#C93B3B]"
            }`}
          >
            {flagged.toFixed(0)} €
          </span>
        </div>
      </div>
      <p className="text-base font-medium text-[#1A1A1A]">{centerHeading}</p>
      <p className="text-sm text-[#6B6B6B] tabular-nums">{subLabel}</p>
    </div>
  );
}
