"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Bill } from "@/lib/schemas/bill";
import type { CrossCheckFlags } from "@/lib/ai/crosscheck";
import { BillViewer } from "./bill-viewer";
import { ConfirmHeatingCard } from "./confirm-heating-card";
import type { EditableBillItem } from "./confirm-item-row";
import { ConfirmItemsSection } from "./confirm-items-section";
import { ConfirmSummaryCard } from "./confirm-summary-card";

interface ConfirmResponse {
  bill: Omit<Bill, "items"> & { items: EditableBillItem[] };
  crossCheckFlags: CrossCheckFlags;
  viewer: { pdfUrl: string | null; pageUrls: string[] };
}

/** Screen 4 side-by-side bill viewer and editable data confirmation form. */
export function ConfirmForm({ checkId }: { checkId: string }) {
  const t = useTranslations("confirm");
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reReading, setReReading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [bill, setBill] = useState<ConfirmResponse["bill"] | null>(null);
  const [flags, setFlags] = useState<CrossCheckFlags>({
    mismatchedAmounts: [],
    mismatchedDates: [],
  });
  const [viewer, setViewer] = useState<{ pdfUrl: string | null; pageUrls: string[] }>({
    pdfUrl: null,
    pageUrls: [],
  });
  const [activePage, setActivePage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch(`/api/checks/${checkId}/confirm`, { cache: "no-store" });
        if (cancelled) return;
        if (!res.ok) {
          setLoadError(true);
          return;
        }
        const data = (await res.json()) as ConfirmResponse;
        if (cancelled) return;
        setBill(data.bill);
        setFlags(data.crossCheckFlags);
        setViewer(data.viewer);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [checkId]);

  async function handleReRead() {
    setReReading(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/checks/${checkId}/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceFallback: true }),
      });
      if (!res.ok) {
        setSubmitError(t("validationError"));
        return;
      }
      const reload = await fetch(`/api/checks/${checkId}/confirm`, { cache: "no-store" });
      if (reload.ok) {
        const next = (await reload.json()) as ConfirmResponse;
        setBill(next.bill);
        setFlags(next.crossCheckFlags);
        setViewer(next.viewer);
      }
    } finally {
      setReReading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bill) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/checks/${checkId}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bill),
      });
      if (!res.ok) {
        setSubmitError(t("validationError"));
        return;
      }
      router.push(`/check/${checkId}/result`);
    } catch {
      setSubmitError(t("validationError"));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="text-base text-[#6B6B6B]">{t("loading")}</CardContent>
      </Card>
    );
  }

  if (loadError || !bill) {
    return (
      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="text-base text-[#C93B3B]">{t("loadError")}</p>
          <Link href="/check/upload" className="text-base font-medium text-[#1F4FD8] hover:underline">
            {t("backButton")}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isAmountFlagged = (val: number | null, key?: string) =>
    (key ? (bill.fieldConfidence[key] ?? 1) < 0.7 : false) ||
    (val !== null && flags.mismatchedAmounts.some((m) => Math.abs(m - Math.abs(val)) < 0.01));

  const isDateFlagged = (val: string | null, key: string) =>
    (bill.fieldConfidence[key] ?? 1) < 0.7 ||
    (val !== null && flags.mismatchedDates.includes(val));

  const hasFlags = flags.mismatchedAmounts.length > 0 || flags.mismatchedDates.length > 0;

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <BillViewer
          pageUrls={viewer.pageUrls}
          pdfUrl={viewer.pdfUrl}
          activePage={activePage}
          onSelectPage={setActivePage}
        />
      </div>

      <div className="flex flex-col gap-6 lg:col-span-7">
        {hasFlags && (
          <div className="flex items-start gap-2.5 rounded-[12px] border border-[#C98A00]/40 bg-[#FDF6E6] p-4 text-sm text-[#C98A00]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t("crossCheckBanner")}</span>
          </div>
        )}

        <ConfirmSummaryCard
          bill={bill}
          isDateFlagged={isDateFlagged}
          isAmountFlagged={isAmountFlagged}
          onPatch={(patch) => setBill({ ...bill, ...patch })}
        />
        <ConfirmHeatingCard
          heating={bill.heating}
          onChange={(heating) => setBill({ ...bill, heating })}
        />
        <ConfirmItemsSection
          items={bill.items}
          activePage={activePage}
          isAmountFlagged={isAmountFlagged}
          onChangeItems={(items) => setBill({ ...bill, items })}
          onFocusPage={setActivePage}
        />

        {submitError && (
          <div role="alert" className="flex items-center gap-2 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] px-3 py-2 text-sm text-[#C93B3B]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="secondary"
            disabled={reReading || submitting}
            onClick={() => void handleReRead()}
            className="border-[#C93B3B] text-[#C93B3B] hover:bg-[#FDEEEE]"
          >
            {reReading ? t("reReading") : t("reReadButton")}
          </Button>
          <Button type="submit" disabled={submitting || reReading}>
            {submitting ? t("submitting") : t("submitButton")}
          </Button>
        </div>
      </div>
    </form>
  );
}
