"use client";

import { useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Camera,
  FileText,
  Upload,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface QueuedUploadFile {
  id: string;
  file: File;
  previewUrl: string | null;
  hardToRead: boolean;
}

interface DropZoneProps {
  items: QueuedUploadFile[];
  busy: boolean;
  errorMsg: string | null;
  onAddFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
}

/** Multi-page drop zone with mobile camera capture, quality hints, and page reordering. */
export function DropZone({
  items,
  busy,
  errorMsg,
  onAddFiles,
  onRemove,
  onReorder,
}: DropZoneProps) {
  const t = useTranslations("upload");
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: (accepted) => {
      if (accepted.length > 0) onAddFiles(accepted);
    },
    noClick: true,
    disabled: busy,
  });

  return (
    <div className="flex flex-col gap-4">
      <div
        {...getRootProps()}
        className={cn(
          "flex flex-col items-center justify-center gap-4 rounded-[12px] border border-dashed bg-white p-8 text-center fade-transition",
          isDragActive ? "border-[#1F4FD8] bg-[#FAFAF7]" : "border-[#E5E5E0]",
        )}
      >
        <input {...getInputProps()} />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const list = e.target.files ? Array.from(e.target.files) : [];
            if (list.length > 0) onAddFiles(list);
            e.target.value = "";
          }}
        />

        <p className="text-base font-medium text-[#1A1A1A]">
          {t("dropzoneHeading")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera className="h-5 w-5" aria-hidden="true" />
            <span>{t("takePhoto")}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={open}
          >
            <Upload className="h-5 w-5" aria-hidden="true" />
            <span>{t("uploadFiles")}</span>
          </Button>
        </div>
        <p className="text-sm text-[#6B6B6B]">{t("dropzoneHint")}</p>
        {busy && <p className="text-sm text-[#1F4FD8]">{t("convertingHeic")}</p>}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] px-3 py-2 text-sm text-[#C93B3B]"
        >
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {items.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((item, idx) => (
            <li
              key={item.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) {
                  onReorder(dragIndex, idx);
                }
                setDragIndex(null);
              }}
              className="flex flex-col gap-2 rounded-[12px] border border-[#E5E5E0] bg-white p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#1A1A1A]">
                  {t("pageLabel", { num: idx + 1 })}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={t("moveUp")}
                    disabled={idx === 0}
                    onClick={() => onReorder(idx, idx - 1)}
                    className="rounded-[6px] p-1 text-[#6B6B6B] hover:text-[#1A1A1A] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t("moveDown")}
                    disabled={idx === items.length - 1}
                    onClick={() => onReorder(idx, idx + 1)}
                    className="rounded-[6px] p-1 text-[#6B6B6B] hover:text-[#1A1A1A] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t("removePage")}
                    onClick={() => onRemove(item.id)}
                    className="rounded-[6px] p-1 text-[#6B6B6B] hover:text-[#C93B3B] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {item.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-16 w-14 rounded-[8px] border border-[#E5E5E0] object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-14 items-center justify-center rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7] text-[#6B6B6B]">
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                <span className="truncate text-sm text-[#6B6B6B]">
                  {item.file.name}
                </span>
              </div>

              {item.hardToRead && (
                <div className="flex items-center gap-1.5 rounded-[8px] border border-[#C98A00]/30 bg-[#FDF6E6] px-2.5 py-1.5 text-sm text-[#C98A00]">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t("qualityWarning")}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
