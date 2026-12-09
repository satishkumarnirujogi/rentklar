"use client";

import { AlertTriangle, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { COST_CATEGORIES, type CostCategory } from "@/lib/categories";
import type { BillItem, DistributionKey } from "@/lib/schemas/bill";
import { cn } from "@/lib/utils";

export interface EditableBillItem extends BillItem {
  nameEn: string;
  category: CostCategory;
}

const DISTRIBUTION_KEYS: DistributionKey[] = [
  "area",
  "persons",
  "units",
  "consumption",
  "mixed",
  "other",
  "unknown",
];

interface ConfirmItemRowProps {
  item: EditableBillItem;
  index: number;
  flagged: boolean;
  canRemove: boolean;
  onChange: (index: number, next: EditableBillItem) => void;
  onRemove: (index: number) => void;
  onFocusPage: (page: number) => void;
}

/** Editable card for one cost line item on Screen 4 (Confirm data). */
export function ConfirmItemRow({
  item,
  index,
  flagged,
  canRemove,
  onChange,
  onRemove,
  onFocusPage,
}: ConfirmItemRowProps) {
  const t = useTranslations("confirm");

  const update = (patch: Partial<EditableBillItem>) =>
    onChange(index, { ...item, ...patch });

  return (
    <div
      onFocus={() => onFocusPage(item.sourcePage)}
      className={cn(
        "flex flex-col gap-3 rounded-[12px] border bg-white p-4",
        flagged ? "border-[#C98A00] bg-[#FDF6E6]/40" : "border-[#E5E5E0]",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[#1A1A1A]">
            #{index + 1}
          </span>
          {flagged && (
            <span className="inline-flex items-center gap-1 rounded-[8px] border border-[#C98A00]/30 bg-[#FDF6E6] px-2 py-0.5 text-sm font-medium text-[#C98A00]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>{t("pleaseCheck")}</span>
            </span>
          )}
        </div>
        {canRemove && (
          <button
            type="button"
            aria-label={t("removeItem")}
            onClick={() => onRemove(index)}
            className="rounded-[8px] p-1 text-[#6B6B6B] hover:text-[#C93B3B] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("itemNameDe")}</span>
          <input
            type="text"
            required
            value={item.nameDe}
            onChange={(e) => update({ nameDe: e.target.value })}
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base text-[#1A1A1A]"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("itemNameEn")}</span>
          <input
            type="text"
            required
            value={item.nameEn}
            onChange={(e) => update({ nameEn: e.target.value })}
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base text-[#1A1A1A]"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("itemCategory")}</span>
          <select
            value={item.category}
            onChange={(e) =>
              update({ category: e.target.value as CostCategory })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base text-[#1A1A1A]"
          >
            {COST_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {t(`categories.${cat}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("itemShare")}</span>
          <input
            type="number"
            step="0.01"
            required
            value={item.tenantShareEur}
            onChange={(e) =>
              update({ tenantShareEur: Number.parseFloat(e.target.value) || 0 })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums text-[#1A1A1A]"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("itemBuildingTotal")}</span>
          <input
            type="number"
            step="0.01"
            value={item.buildingTotalEur ?? ""}
            onChange={(e) =>
              update({
                buildingTotalEur:
                  e.target.value === "" ? null : Number.parseFloat(e.target.value) || 0,
              })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums text-[#1A1A1A]"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-[#6B6B6B]">
          <span>{t("itemKey")}</span>
          <select
            value={item.distributionKey}
            onChange={(e) =>
              update({ distributionKey: e.target.value as DistributionKey })
            }
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base text-[#1A1A1A]"
          >
            {DISTRIBUTION_KEYS.map((key) => (
              <option key={key} value={key}>
                {t(`keys.${key}`)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
          <input
            type="checkbox"
            checked={item.estimated}
            onChange={(e) => update({ estimated: e.target.checked })}
            className="h-4 w-4 accent-[#1F4FD8]"
          />
          <span>{t("itemEstimated")}</span>
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-[#6B6B6B]">
          <span>{t("itemPage")}</span>
          <input
            type="number"
            min="1"
            max="10"
            value={item.sourcePage}
            onChange={(e) =>
              update({
                sourcePage: Math.max(1, Number.parseInt(e.target.value, 10) || 1),
              })
            }
            className="h-8 w-16 rounded-[8px] border border-[#E5E5E0] bg-white px-2 text-sm tabular-nums text-[#1A1A1A]"
          />
        </label>
      </div>
    </div>
  );
}
