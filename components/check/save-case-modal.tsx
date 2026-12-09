"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

interface SaveCaseModalProps {
  open: boolean;
  pdfHref: string;
  onClose: () => void;
}

/** Modal over Result screen explaining Phase 3 save flow while PDF download works immediately. */
export function SaveCaseModal({ open, pdfHref, onClose }: SaveCaseModalProps) {
  const t = useTranslations("result");
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A1A]/40 p-4"
    >
      <div className="w-full max-w-[460px] rounded-[12px] border border-[#E5E5E0] bg-white p-6">
        <h2 className="text-[18px] font-semibold text-[#1A1A1A]">
          {t("saveModalTitle")}
        </h2>
        <p className="mt-2 text-base text-[#6B6B6B]">{t("saveModalBody")}</p>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("closeModal")}
          </Button>
          <a
            href={pdfHref}
            className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-5 py-2.5 text-base font-medium text-white hover:bg-[#183FA8] fade-transition"
          >
            {t("downloadPdf")}
          </a>
        </div>
      </div>
    </div>
  );
}
