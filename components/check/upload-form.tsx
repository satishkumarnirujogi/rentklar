"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  assessImageReadability,
  isHeicFile,
  normalizeUploadFile,
} from "@/lib/client/image-quality";
import { DropZone, type QueuedUploadFile } from "./drop-zone";
import { UploadFactsCard } from "./upload-facts-card";

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_FILES = 10;

function isSupportedFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return (
    isHeicFile(file) ||
    type === "application/pdf" ||
    type === "image/jpeg" ||
    type === "image/png" ||
    type === "image/webp" ||
    name.endsWith(".pdf") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png") ||
    name.endsWith(".webp")
  );
}

/** Screen 2 form combining multi-page bill upload and the 4 tenant facts. */
export function UploadForm() {
  const t = useTranslations("upload");
  const router = useRouter();

  const [items, setItems] = useState<QueuedUploadFile[]>([]);
  const [converting, setConverting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [flatSizeM2, setFlatSizeM2] = useState("");
  const [monthlyAdvanceEur, setMonthlyAdvanceEur] = useState("");
  const [receivedOn, setReceivedOn] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [moveInOn, setMoveInOn] = useState("");

  async function handleAddFiles(rawFiles: File[]) {
    setFileError(null);
    setSubmitError(null);

    if (items.length + rawFiles.length > MAX_FILES) {
      setFileError(t("tooManyPages"));
      return;
    }

    for (const f of rawFiles) {
      if (!isSupportedFile(f)) {
        setFileError(t("unsupportedType"));
        return;
      }
    }

    setConverting(true);
    try {
      const normalized = await Promise.all(rawFiles.map(normalizeUploadFile));
      const nextBytes =
        items.reduce((sum, item) => sum + item.file.size, 0) +
        normalized.reduce((sum, f) => sum + f.size, 0);

      if (nextBytes > MAX_BYTES) {
        setFileError(t("fileTooLarge"));
        return;
      }

      const queued: QueuedUploadFile[] = await Promise.all(
        normalized.map(async (file) => {
          const isImage = file.type.startsWith("image/");
          const hardToRead = isImage ? await assessImageReadability(file) : false;
          return {
            id: crypto.randomUUID(),
            file,
            previewUrl: isImage ? URL.createObjectURL(file) : null,
            hardToRead,
          };
        }),
      );

      setItems((prev) => [...prev, ...queued]);
    } finally {
      setConverting(false);
    }
  }

  function handleRemove(id: string) {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }

  function handleReorder(fromIndex: number, toIndex: number) {
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      if (!moved) return prev;
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  }

  const flatSizeTrimmed = flatSizeM2.trim();
  const flatSizeNum = flatSizeTrimmed ? Number.parseFloat(flatSizeTrimmed) : null;
  const flatSizeValid =
    flatSizeNum === null || (Number.isFinite(flatSizeNum) && flatSizeNum > 0);
  const canSubmit = items.length > 0 && flatSizeValid && !converting && !submitting;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      for (const item of items) {
        formData.append("files", item.file);
      }
      if (flatSizeNum !== null) {
        formData.append("flatSizeM2", String(flatSizeNum));
      }
      if (monthlyAdvanceEur.trim()) {
        formData.append("monthlyAdvanceEur", monthlyAdvanceEur.trim());
      }
      formData.append("receivedOn", receivedOn);
      if (moveInOn.trim()) {
        formData.append("moveInOn", moveInOn.trim());
      }

      const res = await fetch("/api/checks", { method: "POST", body: formData });
      const data = (await res.json()) as { checkId?: string; error?: string };

      if (res.status === 429) {
        setSubmitError(t("rateLimitedError"));
        return;
      }
      if (!res.ok || !data.checkId) {
        if (data.error === "too_many_pages") setSubmitError(t("tooManyPages"));
        else if (data.error === "file_too_large") setSubmitError(t("fileTooLarge"));
        else setSubmitError(t("genericError"));
        return;
      }

      router.push(`/check/${data.checkId}/reading`);
    } catch {
      setSubmitError(t("genericError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <DropZone
          items={items}
          busy={converting}
          errorMsg={fileError}
          onAddFiles={handleAddFiles}
          onRemove={handleRemove}
          onReorder={handleReorder}
        />
      </div>

      <div className="lg:col-span-5">
        <UploadFactsCard
          flatSizeM2={flatSizeM2}
          monthlyAdvanceEur={monthlyAdvanceEur}
          receivedOn={receivedOn}
          moveInOn={moveInOn}
          canSubmit={canSubmit}
          submitting={submitting}
          submitError={submitError}
          onFlatSizeChange={setFlatSizeM2}
          onMonthlyAdvanceChange={setMonthlyAdvanceEur}
          onReceivedOnChange={setReceivedOn}
          onMoveInOnChange={setMoveInOn}
        />
      </div>
    </form>
  );
}
