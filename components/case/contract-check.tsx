"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { DropZone, type QueuedUploadFile } from "@/components/check/drop-zone";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CostCategory } from "@/lib/categories";
import { isHeicFile, normalizeUploadFile } from "@/lib/client/image-quality";

export interface ContractChecklistItem {
  index: number;
  nameDe: string;
  nameEn: string;
  category: CostCategory;
}

export interface ContractCheckData {
  referencesBetrKV: boolean;
  listedCostTypes: CostCategory[];
  quotes: string[];
}

interface ContractCheckProps {
  caseId: string;
  items: ContractChecklistItem[];
  initialResult: ContractCheckData | null;
}

/** Screen 7 optional rental contract upload and two-column clause checklist. */
export function ContractCheck({
  caseId,
  items,
  initialResult,
}: ContractCheckProps) {
  const t = useTranslations("contract");
  const tUpload = useTranslations("upload");

  const [files, setFiles] = useState<QueuedUploadFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ContractCheckData | null>(initialResult);

  async function handleAddFiles(rawFiles: File[]) {
    setErrorMsg(null);
    if (files.length + rawFiles.length > 10) {
      setErrorMsg(tUpload("tooManyPages"));
      return;
    }
    setBusy(true);
    try {
      const normalized = await Promise.all(
        rawFiles.map((f) => (isHeicFile(f) ? normalizeUploadFile(f) : Promise.resolve(f))),
      );
      const queued: QueuedUploadFile[] = normalized.map((file) => ({
        id: crypto.randomUUID(),
        file,
        previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        hardToRead: false,
      }));
      setFiles((prev) => [...prev, ...queued]);
    } finally {
      setBusy(false);
    }
  }

  async function handleAnalyze() {
    if (files.length === 0 || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      for (const f of files) formData.append("files", f.file);
      const res = await fetch(`/api/cases/${caseId}/contract`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        setErrorMsg(t("error"));
        return;
      }
      const data = (await res.json()) as { contractCheck: ContractCheckData };
      setResult(data.contractCheck);
    } catch {
      setErrorMsg(t("error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <DropZone
        items={files}
        busy={busy}
        errorMsg={errorMsg}
        onAddFiles={handleAddFiles}
        onRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
        onReorder={(from, to) =>
          setFiles((prev) => {
            const copy = [...prev];
            const [m] = copy.splice(from, 1);
            if (m) copy.splice(to, 0, m);
            return copy;
          })
        }
      />

      <div className="flex justify-end">
        <Button
          type="button"
          disabled={files.length === 0 || busy || submitting}
          onClick={() => void handleAnalyze()}
        >
          {submitting ? t("analyzing") : t("analyzeButton")}
        </Button>
      </div>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>{t("checklistTitle")}</CardTitle>
            <p className="text-sm text-[#6B6B6B]">{t("disclaimer")}</p>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="divide-y divide-[#E5E5E0] rounded-[8px] border border-[#E5E5E0]">
              {items.map((item) => {
                const covered =
                  result.referencesBetrKV ||
                  result.listedCostTypes.includes(item.category);
                return (
                  <div
                    key={item.index}
                    className="grid grid-cols-1 gap-2 px-4 py-3 sm:grid-cols-2 sm:items-center"
                  >
                    <div>
                      <p className="text-base font-medium text-[#1A1A1A]">
                        {item.nameEn}
                      </p>
                      <p className="text-sm text-[#6B6B6B]">{item.nameDe}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {covered ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1E8E5A]" aria-hidden="true" />
                          <span className="text-sm font-medium text-[#1E8E5A]">
                            {result.referencesBetrKV ? t("coveredBetrKV") : t("coveredListed")}
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-5 w-5 shrink-0 text-[#C93B3B]" aria-hidden="true" />
                          <span className="text-sm font-medium text-[#C93B3B]">
                            {t("notFound")}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {result.quotes.length > 0 && (
              <div className="flex flex-col gap-2 rounded-[8px] bg-[#FAFAF7] p-4">
                <span className="text-sm font-semibold text-[#1A1A1A]">
                  {t("quotesTitle")}
                </span>
                {result.quotes.map((q, idx) => (
                  <blockquote key={idx} className="border-l-2 border-[#1F4FD8] pl-3 text-sm text-[#6B6B6B]">
                    “{q}”
                  </blockquote>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {errorMsg && (
        <div role="alert" className="flex items-center gap-2 text-sm text-[#C93B3B]">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
