"use client";

import type { FindingStatus } from "@/lib/schemas/finding";

export interface CostBarSegment {
  itemIndex: number;
  nameEn: string;
  amountEur: number;
  status: FindingStatus;
}

interface CostBarStackProps {
  segments: CostBarSegment[];
  title: string;
  hint: string;
  onSelectItem: (itemIndex: number) => void;
}

const STATUS_COLORS: Record<FindingStatus, string> = {
  likely_error: "bg-[#C93B3B]",
  check: "bg-[#C98A00]",
  fine: "bg-[#1E8E5A]",
};

/** Full-width stacked horizontal cost bar where tapping a segment scrolls to that item card. */
export function CostBarStack({
  segments,
  title,
  hint,
  onSelectItem,
}: CostBarStackProps) {
  const positive = segments.filter((s) => s.amountEur > 0);
  const sum = positive.reduce((acc, s) => acc + s.amountEur, 0);

  if (sum <= 0) return null;

  return (
    <div className="flex flex-col gap-2 rounded-[12px] border border-[#E5E5E0] bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[18px] font-semibold text-[#1A1A1A]">{title}</h2>
        <span className="text-sm text-[#6B6B6B]">{hint}</span>
      </div>

      <div className="flex h-8 w-full overflow-hidden rounded-[8px] border border-[#E5E5E0]">
        {positive.map((seg) => {
          const pct = Math.max(2, (seg.amountEur / sum) * 100);
          return (
            <button
              key={seg.itemIndex}
              type="button"
              onClick={() => onSelectItem(seg.itemIndex)}
              title={`${seg.nameEn}: ${seg.amountEur.toFixed(2)} €`}
              aria-label={`${seg.nameEn}: ${seg.amountEur.toFixed(2)} €`}
              style={{ width: `${pct}%` }}
              className={`${STATUS_COLORS[seg.status]} h-full border-r border-white/60 last:border-r-0 hover:opacity-85 fade-transition cursor-pointer`}
            />
          );
        })}
      </div>
    </div>
  );
}
