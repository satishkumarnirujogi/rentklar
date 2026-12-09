"use client";

import { useState } from "react";
import { ExternalLink, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface BillViewerProps {
  pageUrls: string[];
  pdfUrl: string | null;
  activePage: number;
  onSelectPage: (page: number) => void;
}

/** Zoomable left-column document viewer synced to the active cost-item sourcePage. */
export function BillViewer({
  pageUrls,
  pdfUrl,
  activePage,
  onSelectPage,
}: BillViewerProps) {
  const t = useTranslations("confirm");
  const [zoom, setZoom] = useState(1);

  const safeIndex = Math.max(
    0,
    Math.min(pageUrls.length - 1, activePage - 1),
  );
  const currentImg = pageUrls[safeIndex] ?? null;

  return (
    <Card className="lg:sticky lg:top-6">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle>{t("viewerTitle")}</CardTitle>
        {currentImg && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={t("zoomOut")}
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
              className="rounded-[8px] border border-[#E5E5E0] p-1.5 text-[#6B6B6B] hover:text-[#1A1A1A] cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t("zoomReset")}
              onClick={() => setZoom(1)}
              className="rounded-[8px] border border-[#E5E5E0] p-1.5 text-[#6B6B6B] hover:text-[#1A1A1A] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t("zoomIn")}
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
              className="rounded-[8px] border border-[#E5E5E0] p-1.5 text-[#6B6B6B] hover:text-[#1A1A1A] cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {pageUrls.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {pageUrls.map((_, idx) => {
              const pageNum = idx + 1;
              const isSelected = pageNum === safeIndex + 1;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => onSelectPage(pageNum)}
                  className={cn(
                    "rounded-[8px] border px-3 py-1 text-sm font-medium fade-transition cursor-pointer",
                    isSelected
                      ? "border-[#1F4FD8] bg-[#1F4FD8] text-white"
                      : "border-[#E5E5E0] bg-white text-[#6B6B6B] hover:text-[#1A1A1A]",
                  )}
                >
                  {t("pageTab", { num: pageNum })}
                </button>
              );
            })}
          </div>
        )}

        {currentImg ? (
          <div className="max-h-[70vh] overflow-auto rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentImg}
              alt={t("pageTab", { num: safeIndex + 1 })}
              style={{ width: `${zoom * 100}%` }}
              className="h-auto max-w-none origin-top-left"
            />
          </div>
        ) : pdfUrl ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-[#6B6B6B]">{t("pdfFallbackNotice")}</p>
            <iframe
              src={pdfUrl}
              title={t("viewerTitle")}
              className="h-[65vh] w-full rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7]"
            />
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1F4FD8] hover:underline"
            >
              <span>{t("openPdf")}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
