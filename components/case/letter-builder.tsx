"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, FileDown, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildObjectionLetter, getObjectionFindings } from "@/lib/letters/objection";
import { buildReceiptsLetter } from "@/lib/letters/receipts";
import type { LetterAddressFields, LetterBillContext, LetterKind, SelectableReceiptItem } from "@/lib/letters/types";
import type { Finding } from "@/lib/schemas/finding";
import { cn } from "@/lib/utils";
import { LetterAddressCard } from "./letter-address-card";
import { LetterPreview } from "./letter-preview";

interface LetterBuilderProps {
  caseId: string;
  bill: LetterBillContext;
  findings: Finding[];
  items: SelectableReceiptItem[];
  defaultToday: string;
  defaultReplyBy: string;
  latestLetterId: string | null;
  latestSentOn: string | null;
}

/** Screen 8 letter picker, toggleable findings/items, bilingual preview, PDF export, and mark-as-sent. */
export function LetterBuilder(props: LetterBuilderProps) {
  const t = useTranslations("letters");
  const tRules = useTranslations("rules");
  const eligible = getObjectionFindings(props.findings);

  const [kind, setKind] = useState<LetterKind>("objection");
  const [address, setAddress] = useState<LetterAddressFields>({
    tenantName: "",
    tenantAddress: "",
    landlordName: "",
    landlordAddress: "",
    flatAddress: "",
    city: "",
    today: props.defaultToday,
    replyBy: props.defaultReplyBy,
  });
  const [selectedFindings, setSelectedFindings] = useState<number[]>(() => eligible.map((_, i) => i));
  const [selectedItems, setSelectedItems] = useState<number[]>(() => {
    const r8 = props.findings.filter((f) => f.ruleId === "R8").flatMap((f) => f.itemsAffected);
    return r8.length > 0 ? r8 : props.items.slice(0, 3).map((i) => i.index);
  });
  const [letterId, setLetterId] = useState<string | null>(props.latestLetterId);
  const [sentOn, setSentOn] = useState(props.defaultToday);
  const [markedSentDate, setMarkedSentDate] = useState<string | null>(props.latestSentOn);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const built =
    kind === "objection"
      ? buildObjectionLetter({
          address,
          bill: props.bill,
          selectedFindings: eligible.filter((_, i) => selectedFindings.includes(i)),
        })
      : buildReceiptsLetter({
          address,
          bill: props.bill,
          selectedItems: props.items.filter((i) => selectedItems.includes(i.index)),
        });

  const canDownload =
    address.tenantName.trim() &&
    address.tenantAddress.trim() &&
    address.landlordName.trim() &&
    address.landlordAddress.trim() &&
    address.flatAddress.trim() &&
    address.city.trim();

  async function handleDownloadPdf() {
    if (!canDownload) {
      setErrorMsg(t("fillFieldsError"));
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cases/${props.caseId}/letters`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: kind, ...address, selectedFindingIndices: selectedFindings, selectedItemIndices: selectedItems }),
      });
      const data = (await res.json()) as { letterId?: string; pdfUrl?: string };
      if (!res.ok || !data.pdfUrl) {
        setErrorMsg(t("generateError"));
        return;
      }
      if (data.letterId) setLetterId(data.letterId);
      window.open(data.pdfUrl, "_blank", "noopener,noreferrer");
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkSent() {
    if (!letterId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/cases/${props.caseId}/letters/${letterId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentOn }),
      });
      if (res.ok) setMarkedSentDate(sentOn);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(["objection", "receipts"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setKind(option)}
            className={cn(
              "flex flex-col gap-1 rounded-[12px] border p-5 text-left fade-transition cursor-pointer",
              kind === option ? "border-[#1F4FD8] bg-white ring-1 ring-[#1F4FD8]" : "border-[#E5E5E0] bg-white hover:bg-[#FAFAF7]",
            )}
          >
            <span className="text-base font-semibold text-[#1A1A1A]">{t(`${option}Title`)}</span>
            <span className="text-sm text-[#6B6B6B]">{t(`${option}Subtitle`)}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-5">
          <LetterAddressCard address={address} onChange={setAddress} />
          <Card>
            <CardHeader><CardTitle>{kind === "objection" ? t("toggleFindingsTitle") : t("toggleItemsTitle")}</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-2">
              {kind === "objection"
                ? eligible.map((f, idx) => (
                    <label key={idx} className="inline-flex items-start gap-2 text-sm text-[#1A1A1A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedFindings.includes(idx)}
                        onChange={(e) => setSelectedFindings((p) => (e.target.checked ? [...p, idx] : p.filter((x) => x !== idx)))}
                        className="mt-1 h-4 w-4 accent-[#1F4FD8]"
                      />
                      <span>{tRules(`${f.ruleId}.summary`, f.values)}</span>
                    </label>
                  ))
                : props.items.map((item) => (
                    <label key={item.index} className="inline-flex items-start gap-2 text-sm text-[#1A1A1A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedItems.includes(item.index)}
                        onChange={(e) => setSelectedItems((p) => (e.target.checked ? [...p, item.index] : p.filter((x) => x !== item.index)))}
                        className="mt-1 h-4 w-4 accent-[#1F4FD8]"
                      />
                      <span>{`${item.nameEn} (${item.amountEur.toFixed(2)} €)`}</span>
                    </label>
                  ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-7">
          <LetterPreview letter={built} />
          {errorMsg && (
            <div role="alert" className="flex items-center gap-2 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] px-3 py-2 text-sm text-[#C93B3B]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E5E5E0] bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" value={sentOn} onChange={(e) => setSentOn(e.target.value)} className="h-10 rounded-[8px] border border-[#E5E5E0] px-2.5 text-sm" />
              <Button type="button" variant="secondary" disabled={!letterId || busy} onClick={() => void handleMarkSent()}>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t("markSent")}</span>
              </Button>
              {markedSentDate && (
                <span className="inline-flex items-center gap-1 text-sm text-[#1E8E5A]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t("sentConfirmed", { date: markedSentDate })}</span>
                </span>
              )}
            </div>
            <Button type="button" disabled={busy} onClick={() => void handleDownloadPdf()}>
              <FileDown className="h-4 w-4" aria-hidden="true" />
              <span>{t("downloadPdf")}</span>
            </Button>
          </div>
          <p className="text-sm text-[#6B6B6B]">{t("registeredMailNote")}</p>
        </div>
      </div>
    </div>
  );
}
