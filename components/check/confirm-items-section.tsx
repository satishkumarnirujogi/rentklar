"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmItemRow, type EditableBillItem } from "./confirm-item-row";

interface ConfirmItemsSectionProps {
  items: EditableBillItem[];
  activePage: number;
  isAmountFlagged: (val: number | null, key?: string) => boolean;
  onChangeItems: (items: EditableBillItem[]) => void;
  onFocusPage: (page: number) => void;
}

/** Editable list of bill cost items with add/remove controls for Screen 4. */
export function ConfirmItemsSection({
  items,
  activePage,
  isAmountFlagged,
  onChangeItems,
  onFocusPage,
}: ConfirmItemsSectionProps) {
  const t = useTranslations("confirm");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-semibold text-[#1A1A1A]">
          {t("sectionItems")}
        </h2>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            onChangeItems([
              ...items,
              {
                nameDe: "",
                nameEn: "",
                category: "other",
                buildingTotalEur: null,
                distributionKey: "unknown",
                keyDetail: null,
                tenantShareEur: 0,
                estimated: false,
                confidence: 1,
                sourcePage: activePage,
              },
            ])
          }
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t("addItem")}</span>
        </Button>
      </div>

      {items.map((item, idx) => (
        <ConfirmItemRow
          key={`${idx}-${item.sourcePage}`}
          item={item}
          index={idx}
          flagged={
            item.confidence < 0.7 ||
            isAmountFlagged(item.tenantShareEur) ||
            isAmountFlagged(item.buildingTotalEur)
          }
          canRemove={items.length > 1}
          onChange={(i, next) => {
            const updated = [...items];
            updated[i] = next;
            onChangeItems(updated);
          }}
          onRemove={(i) =>
            onChangeItems(items.filter((_, idx2) => idx2 !== i))
          }
          onFocusPage={onFocusPage}
        />
      ))}
    </div>
  );
}
